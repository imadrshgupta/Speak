import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

class TutorConversation extends Model {}

TutorConversation.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "New conversation",
    },
  },
  {
    sequelize,
    tableName: "tutor_conversations",
    timestamps: true,
  }
);

(TutorConversation as any).associate = (models: any) => {
  TutorConversation.belongsTo(models.User, {
    foreignKey: "user_id",
    as: "user",
  });
  TutorConversation.hasMany(models.TutorMessage, {
    foreignKey: "conversation_id",
    as: "messages",
    onDelete: "CASCADE",
  });
};

export default TutorConversation;
