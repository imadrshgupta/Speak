import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

class AIFeedback extends Model { }

AIFeedback.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },

        session_id: {
            type: DataTypes.UUID,
            allowNull: false,
            unique: true,
            references: {
                model: "speaking_sessions",
                key: "id",
            },
        },

        grammar_score: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        vocabulary_score: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        fluency_score: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        confidence_score: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        grammar_feedback: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        vocabulary_feedback: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        fluency_feedback: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        confidence_feedback: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        overall_feedback: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        suggestions: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: 'ai_Feedback',
        timestamps: true,
        underscored: true,
    }
);

(AIFeedback as any).associate = (models: any) => {
    AIFeedback.belongsTo(models.SpeakingSession, { foreignKey: "session_id", as: "speakingSession", onDelete: "CASCADE" });
};

export default AIFeedback;
