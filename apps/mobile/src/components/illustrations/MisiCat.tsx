import React, { useEffect } from 'react';
import Svg, { Polygon, Ellipse, Circle, Path, G } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withRepeat, withSequence, withTiming, withSpring, Easing,
} from 'react-native-reanimated';

export type CatMood = 'idle' | 'happy' | 'excited' | 'thinking' | 'celebrating' | 'sad';
interface Props { mood?: CatMood; size?: number; animate?: boolean; }

const FUR = '#FFE5A0', EAR_I = '#FF9FBE', MUZZLE = '#FFF8E8';
const WHITE = '#FFFFFF', IRIS = '#3DC8BE', RING = '#1A9A92';
const PUPIL = '#18102C', NOSE = '#FF7898', MOUTH = '#9A7060';
const WISK = '#C8A870', BLUSH = '#FFB0C2';
const LX = 38, RX = 72, EY = 58;

function Eyes({ mood }: { mood: CatMood }) {
  if (mood === 'happy' || mood === 'celebrating') return (
    <G>
      <Path d={`M${LX-13},${EY+5} Q${LX},${EY-12} ${LX+13},${EY+5}`} stroke={PUPIL} strokeWidth="4" strokeLinecap="round" fill="none"/>
      <Path d={`M${RX-13},${EY+5} Q${RX},${EY-12} ${RX+13},${EY+5}`} stroke={PUPIL} strokeWidth="4" strokeLinecap="round" fill="none"/>
      <Ellipse cx={LX-15} cy={EY+14} rx="10" ry="5" fill={BLUSH} opacity={0.5}/>
      <Ellipse cx={RX+15} cy={EY+14} rx="10" ry="5" fill={BLUSH} opacity={0.5}/>
      <Path d={`M42,${EY+22} Q55,${EY+32} 68,${EY+22}`} stroke={MOUTH} strokeWidth="2.5" strokeLinecap="round" fill="none"/>
    </G>
  );
  if (mood === 'sad') return (
    <G>
      <Path d={`M${LX-12},${EY-6} Q${LX},${EY+12} ${LX+12},${EY-6}`} stroke={PUPIL} strokeWidth="3.8" strokeLinecap="round" fill="none"/>
      <Path d={`M${RX-12},${EY-6} Q${RX},${EY+12} ${RX+12},${EY-6}`} stroke={PUPIL} strokeWidth="3.8" strokeLinecap="round" fill="none"/>
      <Path d={`M44,${EY+24} Q55,${EY+16} 66,${EY+24}`} stroke={MOUTH} strokeWidth="2.2" strokeLinecap="round" fill="none"/>
    </G>
  );
  if (mood === 'thinking') return (
    <G>
      <Path d={`M${LX-11},${EY} Q${LX},${EY-8} ${LX+11},${EY}`} stroke={PUPIL} strokeWidth="3.5" strokeLinecap="round" fill="none"/>
      <Ellipse cx={RX} cy={EY} rx="13" ry="14" fill={WHITE}/>
      <Circle cx={RX} cy={EY} r="10" fill={RING}/><Circle cx={RX} cy={EY} r="8" fill={IRIS}/><Circle cx={RX} cy={EY} r="5" fill={PUPIL}/>
      <Circle cx={RX+4} cy={EY-4} r="2.5" fill={WHITE}/>
      <Path d={`M46,${EY+22} Q56,${EY+24} 63,${EY+20}`} stroke={MOUTH} strokeWidth="2" strokeLinecap="round" fill="none"/>
    </G>
  );
  const big = mood === 'excited';
  const rw = big?14:12, rh = big?15:13, ir = big?10:8, pr = big?6.5:5;
  return (
    <G>
      {[LX,RX].map((cx,i) => (
        <G key={i}>
          <Ellipse cx={cx} cy={EY} rx={rw} ry={rh} fill={WHITE}/>
          <Circle cx={cx} cy={EY} r={ir+1.5} fill={RING}/><Circle cx={cx} cy={EY} r={ir} fill={IRIS}/><Circle cx={cx} cy={EY} r={pr} fill={PUPIL}/>
          <Circle cx={cx+4} cy={EY-4} r={big?4:3} fill={WHITE}/><Circle cx={cx+5} cy={EY+3} r={big?2:1.5} fill={WHITE} opacity={0.7}/>
        </G>
      ))}
      {big && <G><Ellipse cx={LX-15} cy={EY+14} rx="10" ry="5" fill={BLUSH} opacity={0.45}/><Ellipse cx={RX+15} cy={EY+14} rx="10" ry="5" fill={BLUSH} opacity={0.45}/></G>}
      <Path d={`M44,${EY+21} Q55,${EY+29} 66,${EY+21}`} stroke={MOUTH} strokeWidth="2.2" strokeLinecap="round" fill="none"/>
    </G>
  );
}

export function MisiCat({ mood='idle', size=100, animate=true }: Props) {
  const ty=useSharedValue(0), sc=useSharedValue(1), rot=useSharedValue(0);
  useEffect(() => {
    sc.value=1; rot.value=0; ty.value=0;
    if (!animate) return;
    ty.value = withRepeat(withSequence(withTiming(-8,{duration:1800,easing:Easing.inOut(Easing.sin)}),withTiming(0,{duration:1800,easing:Easing.inOut(Easing.sin)})),-1,false);
    if (mood==='celebrating') {
      sc.value=withSequence(withSpring(1.2,{damping:5,stiffness:180}),withSpring(0.93),withSpring(1.07),withSpring(1,{damping:10}));
      rot.value=withSequence(withTiming(-11,{duration:90}),withTiming(11,{duration:110}),withTiming(-6,{duration:90}),withTiming(6,{duration:90}),withTiming(0,{duration:80}));
    }
    if (mood==='excited') sc.value=withRepeat(withSequence(withSpring(1.09,{damping:5}),withSpring(1,{damping:8})),-1,true);
    if (mood==='sad') sc.value=withSpring(0.93,{damping:8});
  },[mood,animate]);
  const style=useAnimatedStyle(()=>({transform:[{translateY:ty.value},{scale:sc.value},{rotate:`${rot.value}deg`}]}));
  return (
    <Animated.View style={[{width:size,height:size},style]}>
      <Svg width={size} height={size} viewBox="0 0 110 108">
        <Polygon points="55,24 68,27 82,6 90,30 102,68 88,95 55,101 22,95 8,68 20,30 28,6 42,27" fill={FUR}/>
        <Polygon points="29,12 21,28 40,27" fill={EAR_I}/>
        <Polygon points="81,12 89,28 70,27" fill={EAR_I}/>
        <Ellipse cx="55" cy="78" rx="18" ry="13" fill={MUZZLE}/>
        <Path d="M 2,70 L 30,68" stroke={WISK} strokeWidth="1.1" strokeLinecap="round" opacity={0.6}/>
        <Path d="M 2,76 L 30,74" stroke={WISK} strokeWidth="1.1" strokeLinecap="round" opacity={0.6}/>
        <Path d="M 108,70 L 80,68" stroke={WISK} strokeWidth="1.1" strokeLinecap="round" opacity={0.6}/>
        <Path d="M 108,76 L 80,74" stroke={WISK} strokeWidth="1.1" strokeLinecap="round" opacity={0.6}/>
        <Path d="M 52,70 Q 55,66 58,70 Q 55,74 52,70 Z" fill={NOSE}/>
        <Eyes mood={mood}/>
        <Ellipse cx="38" cy="106" rx="13" ry="6" fill={FUR}/>
        <Ellipse cx="72" cy="106" rx="13" ry="6" fill={FUR}/>
      </Svg>
    </Animated.View>
  );
}
