module.exports = {
  createWorkletRuntime: () => ({}),
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  makeMutable: initialValue => ({ value: initialValue }),
  isWorkletFunction: () => false,
  registerCustomConcurrencyManager: () => {},
  WorkletsModule: {},
  default: {},
};
