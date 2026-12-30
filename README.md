# Student Management System

A web application for managing students and users, built with Node.js, Express, MySQL, and vanilla HTML/CSS/JavaScript.

## Features
- Admin/proprietor login with JWT authentication
- Role-based access control
- Register users with profile image upload
- Add, view, edit, and delete students
- Form validation and password hashing with bcrypt
- Rate limiting on login, Helmet security headers

## Tech Stack
- Backend: Node.js, Express
- Database: MySQL
- Auth: JWT, bcrypt
- Uploads: Multer
- Frontend: HTML, CSS, JavaScript

## Setup
1. Clone the repo and run `npm install`
2. Create a `.env` file (see `.env.example`)
3. Create the MySQL database and tables
4. Run `node server.js`
5. Open `http://localhost:3000`