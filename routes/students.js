const express=require('express');

const router=express.Router();

const db=require('../config/db');

const jwt=require("jsonwebtoken");

const multer=require('multer');

const path=require('path');

const storage=multer.diskStorage({
  destination:function(req,file,cb){
    cb(null, path.join(__dirname, 'uploads'))
  },
  filename:function(req,file,cb){

    cb(null,Date.now()+path.extname(file.originalname))

  }
})

const upload=multer({storage:storage})

const { authenticateToken, authorisedRole } = require("../middleware/user");

const{body,validationResult}=require('express-validator')


router.get('/viewStudents', authenticateToken,
authorisedRole ('Admin','principal','vice principal','proprietor'), async(req,res)=>{
    try{
        const[students]=await db.query('SELECT * FROM studentsTable');
        res.json(students)
    }catch(error){
        console.error(error)
        return(res.status(500).json({
            message:'failed to retrived students'
        }))
    }
});

router.post(
  "/addStudents", upload.single('img'), authenticateToken, authorisedRole('Admin', 'principal', 'vice principal'),
  [
    body('studentName').trim().notEmpty().withMessage('student name is required').isLength({ max: 50 }).withMessage('student name must not exceed 50 characters'),
    body('course').trim().notEmpty().withMessage('course is required').isLength({ max: 50 }).withMessage('course must not exceed 50 characters'),
    body('department').trim().notEmpty().withMessage('department is required').isLength({ max: 50 }).withMessage('department must not exceed 50 characters'),
    body('fee').isFloat({ min: 0 }).withMessage('fee must be a number')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { studentName, course, department, fee } = req.body;
      const img = req.file ? req.file.filename : null;

      if (!studentName || !course || !department || !fee) {
        return res.status(400).json({
          message: 'studentName, course, department and fee are required'
        });
      }

      const [results] = await db.query(
        'INSERT INTO studentsTable (studentName, course, department, fee, img) VALUES (?, ?, ?, ?, ?)',
        [studentName, course, department, fee, img]
      );

      const newStudent = {
        id: results.insertId,
        studentName,
        course,
        department,
        fee,
        img
      };

      res.json({
        message: "student has been added successfully",
        student: newStudent
      });

    } catch (error) {
      console.error(error);
      res.status(500).json({
        message: 'An error occurred while adding the student'
      });
    }
  }
);

router.get('/viewStudents/:id', authenticateToken,
authorisedRole ('Admin','principal','vice principal','proprietor'),async(req,res)=>{
    try{
        const studentId=Number(req.params.id);
        const [students]=await db.query('SELECT * FROM studentsTable WHERE studentId=?',[studentId]);

        if (students.length ===0){
            return res.status (404).json({
                message:'student not found'
            });
        }

        res.json(students);

    }catch(error){
        console.error(error);
        res.status(500).json({
            message:'failed to get student'
        })
    }
});

router.put('/updateStudents/:id', authenticateToken,
authorisedRole ('Admin','principal'), upload.single('img'), async(req,res)=>{

    try{
        const studentId=Number(req.params.id);
        const{studentName,course,department,fee}=req.body;
        if(!studentName || !course || !department || !fee){
            return res.status(400).json({
                message:'studentName,course,department and fee required'
            });
        }

        let results;
        if (req.file) {
            [results]=await db.query(
                'UPDATE studentsTable SET studentName=?,course=?,department=?,fee=?,img=? WHERE studentId=?',
                [studentName,course,department,fee,req.file.filename,studentId]
            );
        } else {
            [results]=await db.query(
                'UPDATE studentsTable SET studentName=?,course=?,department=?,fee=? WHERE studentId=?',
                [studentName,course,department,fee,studentId]
            );
        }

        if(results.affectedRows===0){
            return res.status(404).json({
                message:'student not found'
            });
        }

        res.json({ message: 'student updated successfully' })

    }catch(error){
        console.error(error);
        res.status(500).json({
            message:'failed to update student'
        })
    }

   });

router.delete('/deleteStudents/:id', authenticateToken,
authorisedRole ('Admin','principal'),async(req,res)=>{

    try{
         const studentId=Number(req.params.id);
         const[result]=await db.query(
            'DELETE FROM studentsTable WHERE studentId=?',
            [studentId]
         );

         if(result.affectedRows===0){
            return res.status(404).json({
                message:'student not found'
            });
         }

         res.json({
            message:'student deleted successfully'
         });

    }catch(error){
        console.error(error);
        res.status(500).json({
            message:'failed to delete student'
        });
    }
});
   


router.get("/searchstudents", authenticateToken,
authorisedRole ('Admin','principal','vice principal','proprietor'),async(req,res)=>{
    const studentName=req.query.studentName;
    if(!studentName){
        return res.status(404).json({
            message:"studentName required"
        })
    };
    const results=students.filter(student=>student.studentName.toLowerCase().include(studentName.toLowerCase()))
    res.json
});

module.exports=router