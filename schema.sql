-- FitPro Database Schema (T-SQL for MSSQL)
-- Run this script to initialize the database

-- Create Database if it doesn't exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'FitProDB')
BEGIN
    CREATE DATABASE FitProDB;
END
GO

USE FitProDB;
GO

-- Users Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
BEGIN
    CREATE TABLE Users (
        UserID INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(50) NOT NULL UNIQUE,
        Email NVARCHAR(100) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );

    CREATE INDEX IX_Users_Email ON Users(Email);
    CREATE INDEX IX_Users_Username ON Users(Username);
END
GO

-- UserProfile Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='UserProfile' AND xtype='U')
BEGIN
    CREATE TABLE UserProfile (
        ProfileID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NOT NULL UNIQUE,
        Age INT CHECK (Age >= 13 AND Age <= 120),
        Gender NVARCHAR(10) CHECK (Gender IN ('male', 'female', 'other')),
        Height_CM DECIMAL(5,2) CHECK (Height_CM >= 50 AND Height_CM <= 300),
        CurrentWeight_KG DECIMAL(5,2) CHECK (CurrentWeight_KG >= 20 AND CurrentWeight_KG <= 500),
        ActivityLevel DECIMAL(2,1) CHECK (ActivityLevel >= 1.2 AND ActivityLevel <= 1.9),
        Goal NVARCHAR(10) CHECK (Goal IN ('cut', 'bulk', 'maintain')),
        BMR DECIMAL(8,2),
        TDEE DECIMAL(8,2),
        TargetCalories DECIMAL(8,2),
        UpdatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_UserProfile_Users FOREIGN KEY (UserID)
            REFERENCES Users(UserID) ON DELETE CASCADE
    );
END
GO

-- Logs Table (Daily tracking)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Logs' AND xtype='U')
BEGIN
    CREATE TABLE Logs (
        LogID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NOT NULL,
        LogDate DATE NOT NULL,
        Water_ML INT DEFAULT 0 CHECK (Water_ML >= 0),
        Calories_In INT DEFAULT 0 CHECK (Calories_In >= 0),
        Protein_G INT DEFAULT 0,
        Carbs_G INT DEFAULT 0,
        Fat_G INT DEFAULT 0,
        Notes NVARCHAR(500),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Logs_Users FOREIGN KEY (UserID)
            REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT UQ_Logs_User_Date UNIQUE (UserID, LogDate)
    );

    CREATE INDEX IX_Logs_UserID_Date ON Logs(UserID, LogDate DESC);
END
GO

-- WeightHistory Table (Track weight over time)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='WeightHistory' AND xtype='U')
BEGIN
    CREATE TABLE WeightHistory (
        WeightID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NOT NULL,
        RecordDate DATE NOT NULL,
        Weight_KG DECIMAL(5,2) NOT NULL CHECK (Weight_KG >= 20 AND Weight_KG <= 500),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_WeightHistory_Users FOREIGN KEY (UserID)
            REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT UQ_Weight_User_Date UNIQUE (UserID, RecordDate)
    );

    CREATE INDEX IX_WeightHistory_UserID_Date ON WeightHistory(UserID, RecordDate DESC);
END
GO

-- Workouts Table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Workouts' AND xtype='U')
BEGIN
    CREATE TABLE Workouts (
        WorkoutID INT IDENTITY(1,1) PRIMARY KEY,
        UserID INT NOT NULL,
        WorkoutDate DATE NOT NULL,
        WorkoutType NVARCHAR(50) NOT NULL,
        DurationMin INT CHECK (DurationMin >= 0),
        CaloriesBurned INT CHECK (CaloriesBurned >= 0),
        Notes NVARCHAR(500),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Workouts_Users FOREIGN KEY (UserID)
            REFERENCES Users(UserID) ON DELETE CASCADE
    );

    CREATE INDEX IX_Workouts_UserID_Date ON Workouts(UserID, WorkoutDate DESC);
END
GO

-- Stored Procedure: Upsert Daily Log
CREATE OR ALTER PROCEDURE sp_UpsertDailyLog
    @UserID INT,
    @LogDate DATE,
    @Water_ML INT = NULL,
    @Calories_In INT = NULL,
    @Protein_G INT = NULL,
    @Carbs_G INT = NULL,
    @Fat_G INT = NULL,
    @Notes NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM Logs WHERE UserID = @UserID AND LogDate = @LogDate)
    BEGIN
        UPDATE Logs
        SET
            Water_ML = COALESCE(@Water_ML, Water_ML),
            Calories_In = COALESCE(@Calories_In, Calories_In),
            Protein_G = COALESCE(@Protein_G, Protein_G),
            Carbs_G = COALESCE(@Carbs_G, Carbs_G),
            Fat_G = COALESCE(@Fat_G, Fat_G),
            Notes = COALESCE(@Notes, Notes)
        WHERE UserID = @UserID AND LogDate = @LogDate;
    END
    ELSE
    BEGIN
        INSERT INTO Logs (UserID, LogDate, Water_ML, Calories_In, Protein_G, Carbs_G, Fat_G, Notes)
        VALUES (@UserID, @LogDate,
                COALESCE(@Water_ML, 0),
                COALESCE(@Calories_In, 0),
                COALESCE(@Protein_G, 0),
                COALESCE(@Carbs_G, 0),
                COALESCE(@Fat_G, 0),
                @Notes);
    END

    SELECT * FROM Logs WHERE UserID = @UserID AND LogDate = @LogDate;
END
GO

-- Stored Procedure: Get User Dashboard Data
CREATE OR ALTER PROCEDURE sp_GetDashboardData
    @UserID INT
AS
BEGIN
    SET NOCOUNT ON;

    -- User Profile
    SELECT * FROM UserProfile WHERE UserID = @UserID;

    -- Today's Log
    SELECT * FROM Logs WHERE UserID = @UserID AND LogDate = CAST(GETDATE() AS DATE);

    -- Last 30 days weight history
    SELECT TOP 30 RecordDate, Weight_KG
    FROM WeightHistory
    WHERE UserID = @UserID
    ORDER BY RecordDate DESC;

    -- Last 7 days logs
    SELECT TOP 7 LogDate, Water_ML, Calories_In, Protein_G, Carbs_G, Fat_G
    FROM Logs
    WHERE UserID = @UserID
    ORDER BY LogDate DESC;
END
GO
