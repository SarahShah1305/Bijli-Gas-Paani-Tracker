import React from "react";
import { Pressable } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function PressableScale({
  children,
  onPress,
  onPressIn,
  onPressOut,
  style,
  disabled,
  accessibilityRole = "button",
  ...props
}) {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (event) => {
    if (!disabled) {
      scale.value = reduceMotion ? 1 : withSpring(0.97, { damping: 16, stiffness: 280 });
      void Haptics.selectionAsync();
    }
    onPressIn?.(event);
  };
  const handlePressOut = (event) => {
    scale.value = reduceMotion ? 1 : withSpring(1, { damping: 14, stiffness: 260 });
    onPressOut?.(event);
  };

  return (
    <AnimatedPressable
      {...props}
      accessibilityRole={accessibilityRole}
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
