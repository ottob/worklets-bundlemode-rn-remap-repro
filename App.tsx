import './global.css'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { Uniwind } from 'uniwind'

Uniwind.setTheme('light')

export default function App() {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true)
  }, [progress])

  // A worklet, so Bundle Mode is actually exercised.
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + progress.value * 0.7,
  }))

  // `View`/`Text` are imported from 'react-native' but resolved to `uniwind/components`
  // by uniwind's Metro resolver (that's the rewrite that collides with Bundle Mode).
  return (
    <View className="flex-1 items-center justify-center gap-6">
      <Animated.View className="h-32 w-32 rounded-2xl bg-orange-500" style={animatedStyle} />
      <Text className="text-base">Worklets Bundle Mode + uniwind</Text>
    </View>
  )
}
