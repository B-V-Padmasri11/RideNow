const h = (fn) => (req, res, next) => fn(req, res).catch(next);

export default h;