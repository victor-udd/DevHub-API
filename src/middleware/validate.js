function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.errors[0].message;
      return next({ status: 400, message });
    }
    req.body = result.data;
    next();
  };
}

export default validate;