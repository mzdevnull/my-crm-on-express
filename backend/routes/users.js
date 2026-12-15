const express = require('express');
const { User } = require('../db/user.entity');
const { myDataSource } = require('../db/app-data-source');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { secretKey } = require('../config.js');

const { authMiddleware } = require('../authMiddleware.js');

const router = express.Router();

router.get("/users", authMiddleware, async function (req, res) {
    try {
        const users = await myDataSource.getRepository(User).find({
            select: { id: true, username: true },
            order: { username: "ASC" },
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

router.get("/users/:id", authMiddleware, async function (req, res) {
        try {
            const user = await myDataSource.getRepository(User).findOneBy({
                id: Number(req.params.id)
            });

            if (!user) {
                return res.status(404).json({ error: "Пользователь не найден" });
            }

            res.json(user);
        } catch (error) {
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.post("/register", async function (req, res) {
        try {
            const userRepository = myDataSource.getRepository(User);

            const { username, email, password } = req.body;

            const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
            if (normalizedEmail) {
                const existingEmail = await userRepository.findOneBy({ email: normalizedEmail });
                if (existingEmail) {
                    return res.status(409).json({ error: "Эта почта уже зарегистрирована" });
                }
            }

            const passwordHash = await bcrypt.hash(password, 10);

            const newUser = userRepository.create({
                username: username,
                email: normalizedEmail,
                password: passwordHash
            });

            const savedUser = await userRepository.save(newUser);

            res.status(201).json({ username: savedUser.username });


        } catch (error) {
            console.error(error);

            res.status(500).json({
                error: "Ошибка сервера"
            });
        }
    });

router.post("/login", async function (req, res) {
        try {
            const userRepository = myDataSource.getRepository(User);

            const { username, email, password } = req.body;
            const normalizedEmail = String(email || "").trim().toLowerCase();
            const user = await userRepository.findOneBy({ username });

            if (!user) {
                return res.status(401).json({
                    error: "Неверный логин или пароль"
                });
            }

            const isPwd = await bcrypt.compare(password, user.password);

            if (!isPwd) {
                return res.status(401).json({
                    error: "Неверный логин или пароль"
                });
            }

            if (user.email && user.email.toLowerCase() !== normalizedEmail) {
                return res.status(401).json({
                    error: "Почта не совпадает с аккаунтом"
                });
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    username: user.username
                },
                secretKey,
                {
                    expiresIn: "1d"
                }
            );

            res.json({ token, username: user.username, email: user.email });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                error: "Ошибка сервера"
            });
        }
    });

module.exports = router;
