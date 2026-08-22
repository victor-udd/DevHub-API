function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const message = result.error.errors[0].message;
      return next({ status: 400, message });
    }
    req[source] = result.data;
    next();
  };
}

export default validate;