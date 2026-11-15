"use strict";
let io = null;
module.exports = { setIo(instance) { io = instance; }, getIo() { return io; } };
