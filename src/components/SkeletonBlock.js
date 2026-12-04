import React, { useEffect } from "react";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "../theme";

export default function SkeletonBlock({ style }) {
  const { colors } = useTheme();
  const opacity = useSharedValue(0.58);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    opacity.value = reduceMotion
      ? 0.72
      : withRepeat(withTiming(0.96, { duration: 850 }), -1, true);
    return () => {
      opacity.value = withTiming(0.58, { duration: 0 });
    };
  }, [opacity, reduceMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ backgroundColor: colors.skeleton }, style, animatedStyle]}
    />
  );
}
