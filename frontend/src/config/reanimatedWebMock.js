const { Animated } = require('react-native');

const mock = {
  ...Animated,
  useAnimatedStyle: () => ({}),
  useSharedValue: initial => ({ value: initial }),
  useDerivedValue: fn => ({ value: fn ? fn() : undefined }),
  useAnimatedScrollHandler: () => () => {},
  useAnimatedGestureHandler: () => () => {},
  withTiming: (toValue, config, cb) => {
    if (cb) cb(true);
    return toValue;
  },
  withSpring: (toValue, config, cb) => {
    if (cb) cb(true);
    return toValue;
  },
  withRepeat: anim => anim,
  withSequence: (...anims) => anims[0],
  withDelay: (delay, anim) => anim,
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  interpolate: () => 0,
  Extrapolate: { EXTEND: 'extend', CLAMP: 'clamp', IDENTITY: 'identity' },
  Extrapolation: { EXTEND: 'extend', CLAMP: 'clamp', IDENTITY: 'identity' },
  Easing: {
    linear: t => t,
    ease: t => t,
    quad: t => t,
    cubic: t => t,
    bezier: () => t => t,
    in: fn => fn,
    out: fn => fn,
    inOut: fn => fn,
  },
  FadeIn: { duration: () => ({ delay: () => ({}) }) },
  FadeOut: { duration: () => ({ delay: () => ({}) }) },
  Layout: { duration: () => ({ delay: () => ({}) }) },
  createAnimatedComponent: Comp => Comp,
  default: {
    ...Animated,
    View: Animated?.View || 'div',
    Text: Animated?.Text || 'span',
    ScrollView: Animated?.ScrollView || 'div',
    Image: Animated?.Image || 'img',
    createAnimatedComponent: Comp => Comp,
    useAnimatedStyle: () => ({}),
    useSharedValue: initial => ({ value: initial }),
    withTiming: toValue => toValue,
    withSpring: toValue => toValue,
  },
};

module.exports = mock;
