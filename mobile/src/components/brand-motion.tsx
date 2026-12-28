import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

const ReducedMotion = createContext(true);
export const useReducedMotion = () => useContext(ReducedMotion);
export const brandEase = Easing.bezier(.2, .75, .25, 1);

export function MotionPreferences({ children }: PropsWithChildren) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let current = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      current = false;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (current) setReduced(value); }).catch(() => {});
    return () => { current = false; subscription.remove(); };
  }, []);
  return <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function BrandPressable({ style, ...props }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => { if (reduced) scale.setValue(1); return () => scale.stopAnimation(); }, [reduced, scale]);
  function press(down: boolean) {
    if (!reduced) Animated.timing(scale, {
      toValue: down ? .97 : 1, duration: down ? 100 : 140, easing: brandEase, useNativeDriver: true,
    }).start();
  }
  return <AnimatedPressable {...props} onPressIn={() => press(true)} onPressOut={() => press(false)}
    style={[style, { transform: [{ scale }] }]} />;
}
