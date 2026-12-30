const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });
const express=require("express");

const router=express.Router();

const db=require('../config/db');

const bcrypt=require('bcrypt');

const jwt=require('jsonwebtoken');

const { authenticateToken, authorisedRole } = require('../middleware/user');

const{body,validationResult}=require('express-validator')

const { rateLimit } = require('express-rate-limit');

const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many login attempts, try again later'
});

router.post('/registerUser', upload.single('imagePath'), authenticateToken, authorisedRole('Admin', 'proprietor'),
[
     body('Full_name').trim().notEmpty().withMessage('Full_name is required').isLength({max:50}).withMessage('Full_name must not exceed 50 characters'),
     body('Email').trim().notEmpty().withMessage('Email is required').isLength({max:50}).withMessage('Email must not exceed 50 characters'),
     body('password').isLength({min:8}).withMessage('password must be at least 8 characters'),
     body('role').trim().notEmpty().withMessage('role is required').isLength({max:50}).withMessage('role must not exceed 50 characters')
],
async (req, res) => {

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const { Full_name, Email, password, role } = req.body;
        const imagePath = req.file ? req.file.filename : null;

        if (!Full_name || !Email || !password || !role) {
            return res.status(400).json({
                message: 'Full_name, Email, password and role are required'
            });
        }

        const [existing] = await db.query('SELECT * FROM `user` WHERE Email = ?', [Email]);
        if (existing.length > 0) {
            return res.status(400).json({
                message: 'Email already exists, please Login instead'
            });
        }

        const hashespassword = await bcrypt.hash(password, 12);

        const [results] = await db.query(
            'INSERT INTO `user` (Full_name, Email, password, role, imagePath) VALUES (?, ?, ?, ?, ?)',
            [Full_name, Email, hashespassword, role, imagePath]
        );

        res.json({
            message: "user has been added successfully",
            User: { UserId: results.insertId, Full_name, Email, role, imagePath }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'failed to add user try again later'
        });
    }
});

router.post('/Login', authLimit, async(req,res)=>{
    try{
        const{Email,password}=req.body;

        if( !Email || !password){
            return res.status(400).json({
                message:'Email and password are required'
            });
        }

        const [users]=await db.query('SELECT * FROM user WHERE Email=?',[Email])
        
        if(users.length===0){
           return res.status(400).json({
            message:'Email invalid'
           });
        }


        const user=users[0]

        const ispasswordvalid=await bcrypt.compare(password,user.password);

        if(!ispasswordvalid){
            return res.status(400).json({
                message:'invalid Email or password'
            });
        }

        const token=jwt.sign(
            {
            userId:user.UserId,
            Email:user.Email,
            role:user.role
        },
        process.env.JWT_SECRET,{
            expiresIn:'1h'
        }
    );

    return res.status(200).json({
        message:'you have successfully logged in',
        token:token,
        user:{
            userId:user.UserId,
            Full_name:user.Full_name,
            Email:user.Email,
            role:user.role
        }
        
    });


        

    }catch(error){
        console.error(error);
       return res.status (400).json({
        message:'failed to login try again later'
       });
    }
});



router.get('/viewUser/:id', authenticateToken, authorisedRole('Admin', 'proprietor'), async (req, res) => {
    try {
        const { id } = req.params;
        const [users] = await db.query(
            'SELECT UserId, Full_name, Email, role, imagePath, created_at FROM `user` WHERE UserId = ?',
            [id]
        );
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(users[0]);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'failed to fetch user' });
    }
});



router.put('/updateUser/:id', authenticateToken, authorisedRole('Admin', 'proprietor'), async (req, res) => {
    try {
        const { Full_name, Email, password, role } = req.body;
        const { id } = req.params;

        if (!Full_name || !Email || !role) {
            return res.status(400).json({
                message: 'Full_name, Email and role are required'
            });
        }

        const [users] = await db.query('SELECT * FROM `user` WHERE UserId = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        const [existing] = await db.query(
            'SELECT * FROM `user` WHERE Email = ? AND UserId != ?', [Email, id]
        );
        if (existing.length > 0) {
            return res.status(400).json({
                message: 'Email already exists, please use another Email'
            });
        }

        if (password) {
            if (password.length < 8) {
                return res.status(400).json({ message: 'password must be at least 8 characters' });
            }
            const hashedPassword = await bcrypt.hash(password, 12);
            await db.query(
                'UPDATE `user` SET Full_name = ?, Email = ?, password = ?, role = ? WHERE UserId = ?',
                [Full_name, Email, hashedPassword, role, id]
            );
        } else {
            await db.query(
                'UPDATE `user` SET Full_name = ?, Email = ?, role = ? WHERE UserId = ?',
                [Full_name, Email, role, id]
            );
        }

        res.json({
            message: 'user has been updated successfully',
            User: { UserId: id, Full_name, Email, role }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'failed to update user try again later'
        });
    }
});



router.get('/viewUsers', authenticateToken, authorisedRole('Admin','proprietor'), async (req, res) => {
  try {
    const [users] = await db.query(`
      SELECT
        UserId,
        Full_name,
        Email,
        role,
        imagePath,
        created_at
      FROM user
      ORDER BY userId ASC
    `);

    if (users.length === 0) {
      return res.status(200).json({
        message: 'No users found',
        users: []
      });
    }

    return res.status(200).json({
      message: 'Users retrieved successfully',
      users: users
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Failed to fetch users' });
  }
});




router.delete('/deleteUser/:id', authenticateToken, authorisedRole('Admin','proprietor'), async (req, res) => {
    try {
        const userId = Number(req.params.id);

        const [result] = await db.query(
            "DELETE FROM user WHERE userId = ?",
            [userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ message: 'Unable to delete user', error });
    }
});

 module.exports=router 