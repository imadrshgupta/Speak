import Joi from "joi";

export const chatSchema = Joi.object({
  conversationId: Joi.string().uuid().optional(),
  messages: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid("user", "assistant").required(),
        content: Joi.string().trim().min(1).max(4000).required(),
      })
    )
    .min(1)
    .max(30)
    .required()
    .custom((messages, helpers) => {
      const last = messages[messages.length - 1];
      if (last.role !== "user") {
        return helpers.error("any.invalid", {
          message: "The last message must be from the user",
        });
      }
      return messages;
    }),
});

export const conversationIdSchema = Joi.object({
  id: Joi.string().uuid().required(),
});
