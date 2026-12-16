-- Упрощённая БД опросника строго по ER-диаграмме пояснительной записки (MS SQL Server / SSMS 19)
IF DB_ID(N'SalonQuizDb') IS NULL
BEGIN
    CREATE DATABASE SalonQuizDb;
END
GO

USE SalonQuizDb;
GO

-- Удаляем старые и текущие таблицы, если пересоздаём схему
IF OBJECT_ID(N'dbo.Answer_services', N'U') IS NOT NULL
    DROP TABLE dbo.Answer_services;
GO

IF OBJECT_ID(N'dbo.Answers', N'U') IS NOT NULL
    DROP TABLE dbo.Answers;
GO

IF OBJECT_ID(N'dbo.Questions', N'U') IS NOT NULL
    DROP TABLE dbo.Questions;
GO

IF OBJECT_ID(N'dbo.QuizOptions', N'U') IS NOT NULL
    DROP TABLE dbo.QuizOptions;
GO

IF OBJECT_ID(N'dbo.QuizQuestions', N'U') IS NOT NULL
    DROP TABLE dbo.QuizQuestions;
GO

IF OBJECT_ID(N'dbo.QuizSubmissions', N'U') IS NOT NULL
    DROP TABLE dbo.QuizSubmissions;
GO

-- 1. Вопросы опросника
CREATE TABLE dbo.Questions
(
    id_question INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    text_question NVARCHAR(150) NOT NULL,
    step_order INT NOT NULL
);
GO

-- 2. Варианты ответов
CREATE TABLE dbo.Answers
(
    id_answer INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_question INT NOT NULL,
    text_answer NVARCHAR(150) NOT NULL,
    CONSTRAINT FK_Answers_Questions
        FOREIGN KEY (id_question) REFERENCES dbo.Questions(id_question)
        ON DELETE CASCADE
);
GO

-- 3. Связь вариантов ответа с услугами CRM «Малахит»
CREATE TABLE dbo.Answer_services
(
    id_link INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_answer INT NOT NULL,
    crm_service_key INT NOT NULL,
    CONSTRAINT FK_AnswerServices_Answers
        FOREIGN KEY (id_answer) REFERENCES dbo.Answers(id_answer)
        ON DELETE CASCADE
);
GO

-- Заполнение таблицы Questions
INSERT INTO dbo.Questions (text_question, step_order)
VALUES
    (N'1. Длина волос', 1),
    (N'2. Планируемая процедура', 2),
    (N'3. Бюджет до', 3);
GO

-- Заполнение таблицы Answers
DECLARE @Q1 INT = (SELECT id_question FROM dbo.Questions WHERE step_order = 1);
DECLARE @Q2 INT = (SELECT id_question FROM dbo.Questions WHERE step_order = 2);

INSERT INTO dbo.Answers (id_question, text_answer)
VALUES
    (@Q1, N'Короткие'),
    (@Q1, N'Средние'),
    (@Q1, N'Длинные'),
    (@Q2, N'Стрижка и укладка'),
    (@Q2, N'Окрашивание'),
    (@Q2, N'Уход и восстановление'),
    (@Q2, N'Мужская стрижка');
GO

-- Привязка вариантов ответа к реальным ключам услуг CRM «Малахит» (филиал 1)
DECLARE @A_Short INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Короткие');
DECLARE @A_Medium INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Средние');
DECLARE @A_Long INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Длинные');
DECLARE @A_Haircut INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Стрижка и укладка');
DECLARE @A_Color INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Окрашивание');
DECLARE @A_Care INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Уход и восстановление');
DECLARE @A_Men INT = (SELECT id_answer FROM dbo.Answers WHERE text_answer = N'Мужская стрижка');

INSERT INTO dbo.Answer_services (id_answer, crm_service_key)
VALUES
    -- Короткие: Стрижка короткие (2), Каре (99), Окрашивание в один тон (18)
    (@A_Short, 2),
    (@A_Short, 99),
    (@A_Short, 18),

    -- Средние: Стрижка средние (498), Каре (99), Декапирование (15)
    (@A_Medium, 498),
    (@A_Medium, 99),
    (@A_Medium, 15),

    -- Длинные: Стрижка длинные (1), Женская стрижка длинный волос (225), Осветление (19)
    (@A_Long, 1),
    (@A_Long, 225),
    (@A_Long, 19),

    -- Стрижка и укладка
    (@A_Haircut, 2),
    (@A_Haircut, 498),
    (@A_Haircut, 1),
    (@A_Haircut, 225),
    (@A_Haircut, 99),

    -- Окрашивание
    (@A_Color, 18),
    (@A_Color, 15),
    (@A_Color, 19),

    -- Уход и восстановление
    (@A_Care, 495),
    (@A_Care, 81),
    (@A_Care, 82),

    -- Мужская стрижка
    (@A_Men, 2);
GO
