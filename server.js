/**
 * FitPro Server - Express + MSSQL
 * Clean, professional fitness tracking API
 */

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const sql = require('mssql');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// MSSQL Configuration
const dbConfig = {
    server: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Global connection pool
let pool;

// Initialize database connection
async function initializeDB() {
    try {
        pool = await sql.connect(dbConfig);
        console.log('Connected to MSSQL database');

        // Auto-create tables if they don't exist
        await createTablesIfNotExist();

        return true;
    } catch (err) {
        console.error('Database connection failed:', err.message);
        return false;
    }
}

// Create tables if they don't exist
async function createTablesIfNotExist() {
    try {
        // Users table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
            CREATE TABLE Users (
                UserID INT IDENTITY(1,1) PRIMARY KEY,
                Username NVARCHAR(50) NOT NULL UNIQUE,
                Email NVARCHAR(100) NOT NULL UNIQUE,
                PasswordHash NVARCHAR(255) NOT NULL,
                CreatedAt DATETIME2 DEFAULT GETDATE()
            )
        `);

        // UserProfile table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='UserProfile' AND xtype='U')
            CREATE TABLE UserProfile (
                ProfileID INT IDENTITY(1,1) PRIMARY KEY,
                UserID INT NOT NULL UNIQUE,
                Age INT NULL,
                Gender NVARCHAR(10) NULL,
                Height_CM DECIMAL(5,2) NULL,
                CurrentWeight_KG DECIMAL(5,2) NULL,
                ActivityLevel DECIMAL(2,1) NULL,
                Goal NVARCHAR(10) NULL,
                BMR DECIMAL(8,2) NULL,
                TDEE DECIMAL(8,2) NULL,
                TargetCalories DECIMAL(8,2) NULL,
                UpdatedAt DATETIME2 DEFAULT GETDATE(),
                CONSTRAINT FK_UserProfile_Users FOREIGN KEY (UserID)
                    REFERENCES Users(UserID) ON DELETE CASCADE
            )
        `);

        // Logs table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Logs' AND xtype='U')
            CREATE TABLE Logs (
                LogID INT IDENTITY(1,1) PRIMARY KEY,
                UserID INT NOT NULL,
                LogDate DATE NOT NULL,
                Water_ML INT DEFAULT 0,
                Calories_In INT DEFAULT 0,
                Protein_G INT DEFAULT 0,
                Carbs_G INT DEFAULT 0,
                Fat_G INT DEFAULT 0,
                Notes NVARCHAR(500) NULL,
                CreatedAt DATETIME2 DEFAULT GETDATE(),
                CONSTRAINT FK_Logs_Users FOREIGN KEY (UserID)
                    REFERENCES Users(UserID) ON DELETE CASCADE,
                CONSTRAINT UQ_Logs_User_Date UNIQUE (UserID, LogDate)
            )
        `);

        // WeightHistory table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='WeightHistory' AND xtype='U')
            CREATE TABLE WeightHistory (
                WeightID INT IDENTITY(1,1) PRIMARY KEY,
                UserID INT NOT NULL,
                RecordDate DATE NOT NULL,
                Weight_KG DECIMAL(5,2) NOT NULL,
                CreatedAt DATETIME2 DEFAULT GETDATE(),
                CONSTRAINT FK_WeightHistory_Users FOREIGN KEY (UserID)
                    REFERENCES Users(UserID) ON DELETE CASCADE,
                CONSTRAINT UQ_Weight_User_Date UNIQUE (UserID, RecordDate)
            )
        `);

        // Workouts table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Workouts' AND xtype='U')
            CREATE TABLE Workouts (
                WorkoutID INT IDENTITY(1,1) PRIMARY KEY,
                UserID INT NOT NULL,
                WorkoutDate DATE NOT NULL,
                WorkoutType NVARCHAR(50) NOT NULL,
                DurationMin INT NULL,
                CaloriesBurned INT NULL,
                Notes NVARCHAR(500) NULL,
                CreatedAt DATETIME2 DEFAULT GETDATE(),
                CONSTRAINT FK_Workouts_Users FOREIGN KEY (UserID)
                    REFERENCES Users(UserID) ON DELETE CASCADE
            )
        `);

        console.log('Database tables verified/created');
    } catch (err) {
        console.error('Error creating tables:', err.message);
    }
}

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET || 'fitpro_default_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Auth middleware
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized - Please log in' });
    }
    next();
};

// Helper: Send error response
const sendError = (res, status, message) => {
    res.status(status).json({ error: message });
};

// ============================================
// AUTH ROUTES
// ============================================

// Register
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return sendError(res, 400, 'All fields are required');
        }

        if (password.length < 6) {
            return sendError(res, 400, 'Password must be at least 6 characters');
        }

        // Check if user exists
        const checkResult = await pool.request()
            .input('email', sql.NVarChar, email)
            .input('username', sql.NVarChar, username)
            .query('SELECT UserID FROM Users WHERE Email = @email OR Username = @username');

        if (checkResult.recordset.length > 0) {
            return sendError(res, 409, 'User with this email or username already exists');
        }

        // Hash password and create user
        const passwordHash = await bcrypt.hash(password, 12);

        const insertResult = await pool.request()
            .input('username', sql.NVarChar, username)
            .input('email', sql.NVarChar, email)
            .input('passwordHash', sql.NVarChar, passwordHash)
            .query(`
                INSERT INTO Users (Username, Email, PasswordHash)
                OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.Email
                VALUES (@username, @email, @passwordHash)
            `);

        const newUser = insertResult.recordset[0];

        // Create empty profile
        await pool.request()
            .input('userId', sql.Int, newUser.UserID)
            .query('INSERT INTO UserProfile (UserID) VALUES (@userId)');

        // Set session
        req.session.userId = newUser.UserID;
        req.session.username = newUser.Username;

        res.status(201).json({
            message: 'Registration successful',
            user: {
                id: newUser.UserID,
                username: newUser.Username,
                email: newUser.Email
            }
        });

    } catch (err) {
        console.error('Registration error:', err.message);
        console.error('Full error:', err);
        sendError(res, 500, 'Registration failed: ' + err.message);
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return sendError(res, 400, 'Email and password are required');
        }

        const result = await pool.request()
            .input('email', sql.NVarChar, email)
            .query('SELECT UserID, Username, Email, PasswordHash FROM Users WHERE Email = @email');

        if (result.recordset.length === 0) {
            return sendError(res, 401, 'Invalid email or password');
        }

        const user = result.recordset[0];
        const validPassword = await bcrypt.compare(password, user.PasswordHash);

        if (!validPassword) {
            return sendError(res, 401, 'Invalid email or password');
        }

        req.session.userId = user.UserID;
        req.session.username = user.Username;

        res.json({
            message: 'Login successful',
            user: {
                id: user.UserID,
                username: user.Username,
                email: user.Email
            }
        });

    } catch (err) {
        console.error('Login error:', err);
        sendError(res, 500, 'Login failed');
    }
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return sendError(res, 500, 'Logout failed');
        }
        res.json({ message: 'Logged out successfully' });
    });
});

// Check auth status
app.get('/api/auth-status', (req, res) => {
    if (req.session.userId) {
        res.json({
            authenticated: true,
            user: {
                id: req.session.userId,
                username: req.session.username
            }
        });
    } else {
        res.json({ authenticated: false });
    }
});

// ============================================
// USER DATA ROUTES
// ============================================

// Get all user data for dashboard
app.get('/api/user-data', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        // Get profile
        const profileResult = await pool.request()
            .input('userId', sql.Int, userId)
            .query('SELECT * FROM UserProfile WHERE UserID = @userId');

        // Get today's log
        const todayLogResult = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT * FROM Logs
                WHERE UserID = @userId AND LogDate = CAST(GETDATE() AS DATE)
            `);

        // Get weight history (last 30 entries)
        const weightResult = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT TOP 30 RecordDate, Weight_KG
                FROM WeightHistory
                WHERE UserID = @userId
                ORDER BY RecordDate ASC
            `);

        // Get logs for last 7 days
        const logsResult = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT TOP 7 LogDate, Water_ML, Calories_In, Protein_G, Carbs_G, Fat_G
                FROM Logs
                WHERE UserID = @userId
                ORDER BY LogDate DESC
            `);

        res.json({
            profile: profileResult.recordset[0] || null,
            todayLog: todayLogResult.recordset[0] || {
                Water_ML: 0,
                Calories_In: 0,
                Protein_G: 0,
                Carbs_G: 0,
                Fat_G: 0
            },
            weightHistory: weightResult.recordset,
            recentLogs: logsResult.recordset
        });

    } catch (err) {
        console.error('Get user data error:', err);
        sendError(res, 500, 'Failed to fetch user data');
    }
});

// Update user profile
app.post('/api/update-profile', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { age, gender, height, weight, activityLevel, goal } = req.body;

        // Calculate BMR using Mifflin-St Jeor
        let bmr = 0;
        if (height && weight && age && gender) {
            if (gender === 'male') {
                bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
            } else {
                bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
            }
        }

        // Calculate TDEE
        const tdee = bmr * (activityLevel || 1.2);

        // Calculate target calories based on goal
        let targetCalories = tdee;
        if (goal === 'cut') {
            targetCalories = tdee - 500;
        } else if (goal === 'bulk') {
            targetCalories = tdee + 300;
        }

        await pool.request()
            .input('userId', sql.Int, userId)
            .input('age', sql.Int, age)
            .input('gender', sql.NVarChar, gender)
            .input('height', sql.Decimal(5, 2), height)
            .input('weight', sql.Decimal(5, 2), weight)
            .input('activityLevel', sql.Decimal(2, 1), activityLevel)
            .input('goal', sql.NVarChar, goal)
            .input('bmr', sql.Decimal(8, 2), bmr)
            .input('tdee', sql.Decimal(8, 2), tdee)
            .input('targetCalories', sql.Decimal(8, 2), targetCalories)
            .query(`
                UPDATE UserProfile
                SET Age = @age,
                    Gender = @gender,
                    Height_CM = @height,
                    CurrentWeight_KG = @weight,
                    ActivityLevel = @activityLevel,
                    Goal = @goal,
                    BMR = @bmr,
                    TDEE = @tdee,
                    TargetCalories = @targetCalories,
                    UpdatedAt = GETDATE()
                WHERE UserID = @userId
            `);

        // Also log weight if provided
        if (weight) {
            await pool.request()
                .input('userId', sql.Int, userId)
                .input('weight', sql.Decimal(5, 2), weight)
                .query(`
                    MERGE WeightHistory AS target
                    USING (SELECT @userId AS UserID, CAST(GETDATE() AS DATE) AS RecordDate) AS source
                    ON target.UserID = source.UserID AND target.RecordDate = source.RecordDate
                    WHEN MATCHED THEN
                        UPDATE SET Weight_KG = @weight
                    WHEN NOT MATCHED THEN
                        INSERT (UserID, RecordDate, Weight_KG)
                        VALUES (@userId, CAST(GETDATE() AS DATE), @weight);
                `);
        }

        res.json({
            message: 'Profile updated successfully',
            calculated: { bmr, tdee, targetCalories }
        });

    } catch (err) {
        console.error('Update profile error:', err);
        sendError(res, 500, 'Failed to update profile');
    }
});

// Update daily log (water, calories, etc.)
app.post('/api/update-log', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { water, calories, protein, carbs, fat, notes } = req.body;

        // Use MERGE to upsert today's log
        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .input('water', sql.Int, water)
            .input('calories', sql.Int, calories)
            .input('protein', sql.Int, protein)
            .input('carbs', sql.Int, carbs)
            .input('fat', sql.Int, fat)
            .input('notes', sql.NVarChar, notes)
            .query(`
                MERGE Logs AS target
                USING (SELECT @userId AS UserID, CAST(GETDATE() AS DATE) AS LogDate) AS source
                ON target.UserID = source.UserID AND target.LogDate = source.LogDate
                WHEN MATCHED THEN
                    UPDATE SET
                        Water_ML = COALESCE(@water, target.Water_ML),
                        Calories_In = COALESCE(@calories, target.Calories_In),
                        Protein_G = COALESCE(@protein, target.Protein_G),
                        Carbs_G = COALESCE(@carbs, target.Carbs_G),
                        Fat_G = COALESCE(@fat, target.Fat_G),
                        Notes = COALESCE(@notes, target.Notes)
                WHEN NOT MATCHED THEN
                    INSERT (UserID, LogDate, Water_ML, Calories_In, Protein_G, Carbs_G, Fat_G, Notes)
                    VALUES (@userId, CAST(GETDATE() AS DATE),
                            COALESCE(@water, 0),
                            COALESCE(@calories, 0),
                            COALESCE(@protein, 0),
                            COALESCE(@carbs, 0),
                            COALESCE(@fat, 0),
                            @notes);

                SELECT * FROM Logs WHERE UserID = @userId AND LogDate = CAST(GETDATE() AS DATE);
            `);

        res.json({
            message: 'Log updated successfully',
            log: result.recordset[0]
        });

    } catch (err) {
        console.error('Update log error:', err);
        sendError(res, 500, 'Failed to update log');
    }
});

// Increment/Decrement water
app.post('/api/water', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { amount } = req.body; // Can be positive or negative

        // Ensure today's log exists first
        await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                IF NOT EXISTS (SELECT 1 FROM Logs WHERE UserID = @userId AND LogDate = CAST(GETDATE() AS DATE))
                BEGIN
                    INSERT INTO Logs (UserID, LogDate, Water_ML) VALUES (@userId, CAST(GETDATE() AS DATE), 0)
                END
            `);

        // Update water amount
        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .input('amount', sql.Int, amount)
            .query(`
                UPDATE Logs
                SET Water_ML = CASE
                    WHEN Water_ML + @amount < 0 THEN 0
                    ELSE Water_ML + @amount
                END
                WHERE UserID = @userId AND LogDate = CAST(GETDATE() AS DATE);

                SELECT Water_ML FROM Logs WHERE UserID = @userId AND LogDate = CAST(GETDATE() AS DATE);
            `);

        res.json({
            message: 'Water updated',
            water: result.recordset[0]?.Water_ML || 0
        });

    } catch (err) {
        console.error('Water update error:', err);
        sendError(res, 500, 'Failed to update water');
    }
});

// Log weight
app.post('/api/log-weight', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { weight, date } = req.body;

        if (!weight) {
            return sendError(res, 400, 'Weight is required');
        }

        const recordDate = date || new Date().toISOString().split('T')[0];

        await pool.request()
            .input('userId', sql.Int, userId)
            .input('weight', sql.Decimal(5, 2), weight)
            .input('date', sql.Date, recordDate)
            .query(`
                MERGE WeightHistory AS target
                USING (SELECT @userId AS UserID, @date AS RecordDate) AS source
                ON target.UserID = source.UserID AND target.RecordDate = source.RecordDate
                WHEN MATCHED THEN
                    UPDATE SET Weight_KG = @weight
                WHEN NOT MATCHED THEN
                    INSERT (UserID, RecordDate, Weight_KG)
                    VALUES (@userId, @date, @weight);
            `);

        // Also update current weight in profile
        await pool.request()
            .input('userId', sql.Int, userId)
            .input('weight', sql.Decimal(5, 2), weight)
            .query('UPDATE UserProfile SET CurrentWeight_KG = @weight WHERE UserID = @userId');

        res.json({ message: 'Weight logged successfully' });

    } catch (err) {
        console.error('Log weight error:', err);
        sendError(res, 500, 'Failed to log weight');
    }
});

// Add workout
app.post('/api/workout', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { type, duration, caloriesBurned, notes, date } = req.body;

        const workoutDate = date || new Date().toISOString().split('T')[0];

        await pool.request()
            .input('userId', sql.Int, userId)
            .input('type', sql.NVarChar, type)
            .input('duration', sql.Int, duration)
            .input('calories', sql.Int, caloriesBurned)
            .input('notes', sql.NVarChar, notes)
            .input('date', sql.Date, workoutDate)
            .query(`
                INSERT INTO Workouts (UserID, WorkoutDate, WorkoutType, DurationMin, CaloriesBurned, Notes)
                VALUES (@userId, @date, @type, @duration, @calories, @notes)
            `);

        res.json({ message: 'Workout logged successfully' });

    } catch (err) {
        console.error('Add workout error:', err);
        sendError(res, 500, 'Failed to log workout');
    }
});

// Get workouts
app.get('/api/workouts', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;

        const result = await pool.request()
            .input('userId', sql.Int, userId)
            .query(`
                SELECT TOP 30 WorkoutID, WorkoutDate, WorkoutType, DurationMin, CaloriesBurned, Notes
                FROM Workouts
                WHERE UserID = @userId
                ORDER BY WorkoutDate DESC, CreatedAt DESC
            `);

        res.json({ workouts: result.recordset });

    } catch (err) {
        console.error('Get workouts error:', err);
        sendError(res, 500, 'Failed to fetch workouts');
    }
});

// Update password
app.post('/api/update-password', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return sendError(res, 400, 'Both current and new password are required');
        }

        if (newPassword.length < 6) {
            return sendError(res, 400, 'New password must be at least 6 characters');
        }

        // Verify current password
        const userResult = await pool.request()
            .input('userId', sql.Int, userId)
            .query('SELECT PasswordHash FROM Users WHERE UserID = @userId');

        const validPassword = await bcrypt.compare(currentPassword, userResult.recordset[0].PasswordHash);

        if (!validPassword) {
            return sendError(res, 401, 'Current password is incorrect');
        }

        // Update password
        const newHash = await bcrypt.hash(newPassword, 12);

        await pool.request()
            .input('userId', sql.Int, userId)
            .input('hash', sql.NVarChar, newHash)
            .query('UPDATE Users SET PasswordHash = @hash WHERE UserID = @userId');

        res.json({ message: 'Password updated successfully' });

    } catch (err) {
        console.error('Update password error:', err);
        sendError(res, 500, 'Failed to update password');
    }
});

// ============================================
// STATIC ROUTES
// ============================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/settings', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'settings.html'));
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
async function startServer() {
    const dbConnected = await initializeDB();

    if (!dbConnected) {
        console.log('Warning: Starting server without database connection');
        console.log('Some features may not work until database is available');
    }

    app.listen(PORT, () => {
        console.log(`FitPro server running on http://localhost:${PORT}`);
    });
}

startServer();
