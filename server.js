const path=require('path')

const helmet=require('helmet');

const express=require('express');

const cors=require('cors');

const app = express();

app.use(cors());

app.use(express.static(path.join(__dirname,'routes','public','cooladmin'), { index: false }))

app.use('/uploads', express.static(path.join(__dirname, 'routes', 'uploads')));


app.use(helmet({ contentSecurityPolicy: false }));

app.use((err,req,res,next)=>{    res.json({
        message: "internal error"
    })
})

const studentRoutes=require("./routes/students");



const userRoutes=require('./routes/user');



app.use(express.json());

app.use((req,res,next)=>{
    // console.log("request recieved")
    console.log(`request recieved at ${req.method} ${req.url} ${new Date().toLocaleTimeString()}`);
    next()
});

app.get("/",(req,res)=>{
    res.sendFile(path.join(__dirname,'routes','public','cooladmin','login.html'))
})

app.use("/students",studentRoutes);

app.use('/user',userRoutes);



app.use((req,res)=>{
    return(res.status(404).json({
        message:"routes not found"
    }));
})


app.use((err,req,res,next)=>{
    console.log(err.stack)
    return(res.status(500).json({
        message:"error not found"
    }));
});


const PORT=process.env.PORT ||3000;
app.listen(PORT,()=>{
    console.log(`server running on port${PORT}`);
});