import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { sequelize } from './config/database';
// Importing the models index registers all Sequelize associations
// (the associate() methods are invoked here). Without it, eager loading
// fails with "X is not associated to Y!".
import './models';

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        // `alter: true` keeps existing tables in sync with the models (e.g. adds
        // columns like `avatar` that were introduced after the DB was created).
        await sequelize.sync({ alter: true });

        console.log('Database Connected');

        app.listen(PORT, () => {
            console.log(`Server running on chl rha h ${PORT}`);
        });
    } catch (error) {
        console.error(error);
    }
}

startServer();