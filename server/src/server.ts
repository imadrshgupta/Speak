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
        await sequelize.sync();

        console.log('Database Connected');

        app.listen(PORT, () => {
            console.log(`Server running on chl rha h ${PORT}`);
        });
    } catch (error) {
        console.error(error);
    }
}

startServer();