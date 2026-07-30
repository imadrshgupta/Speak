import User from "./user.model";
import RefreshToken from "./refreshToken.model";
import PasswordResetToken from "./passwordResetToken";
import SpeakingSession from "./speakingSesssion.model";
import aiFeedback from "./aiFeedback";

const models : any = {
    User,
    RefreshToken,
    PasswordResetToken,
    SpeakingSession,
    aiFeedback
};

Object.keys(models).forEach((modelName) => {
    if(models[modelName].associate) {
        models[modelName].associate(models);
    }
});

export default models;

