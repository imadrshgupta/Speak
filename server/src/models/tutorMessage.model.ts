import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

class TutorMessage extends Model {}

TutorMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    conversation_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: "tutor_conversations",
        key: "id",
      },
    },
    role: {
      type: DataTypes.ENUM("user", "assistant"),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "tutor_messages",
    timestamps: true,
  }
);

(TutorMessage as any).associate = (models: any) => {
  TutorMessage.belongsTo(models.TutorConversation, {
    foreignKey: "conversation_id",
    as: "conversation",
    onDelete: "CASCADE",
  });
};

export default TutorMessage;
