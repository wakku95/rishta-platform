import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  Ellipse,
  Path,
  Circle,
  Line,
  Rect,
  G,
} from 'react-native-svg';
import { Colors } from '../../constants/colors';

/**
 * Exact mobile port of the RaabtaNow website's 3.8s seamless looping Pakistani
 * Bride & Groom SVG illustration (MatrimonialHeroAnimation).
 * Uses layered Animated.Views (useNativeDriver: true) + react-native-svg for 60fps
 * butter-smooth motion on both Android and iOS with zero layout shift.
 */
export default function MatrimonialHeroAnimation() {
  const coupleProgress = useRef(new Animated.Value(0)).current;
  const heartProgress = useRef(new Animated.Value(0)).current;
  const sparkleProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const coupleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(coupleProgress, {
          toValue: 1,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coupleProgress, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const heartLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heartProgress, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heartProgress, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleProgress, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleProgress, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    coupleLoop.start();
    heartLoop.start();
    sparkleLoop.start();

    return () => {
      coupleLoop.stop();
      heartLoop.stop();
      sparkleLoop.stop();
    };
  }, [coupleProgress, heartProgress, sparkleProgress]);

  const groomTranslateX = coupleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 8],
  });

  const brideTranslateX = coupleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const heartScale = heartProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.12],
  });

  const heartTranslateY = heartProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [2, -4],
  });

  const sparkleOpacity = sparkleProgress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.35, 1, 0.35],
  });

  const sparkleTranslateY = sparkleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -5],
  });

  return (
    <View
      style={styles.card}
      accessibilityRole="image"
      accessibilityLabel="Animated illustration of a Pakistani bride and groom in traditional wedding attire with a glowing heart between them"
    >
      <View style={styles.stage}>
        {/* Layer 1: Decorative Nikah Arch, Ambient Halo & Floral Corner Accents */}
        <Svg viewBox="0 0 380 230" width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="rnAnimGlow" cx="50%" cy="52%" r="48%">
              <Stop offset="0%" stopColor="#F5C84C" stopOpacity="0.28" />
              <Stop offset="55%" stopColor="#E9DFF2" stopOpacity="0.32" />
              <Stop offset="100%" stopColor="#FFFDF9" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Ellipse cx="190" cy="128" rx="132" ry="76" fill="url(#rnAnimGlow)" />

          <Path
            d="M54 202 V112 C54 62 114 26 190 26 C266 26 326 62 326 112 V202"
            stroke="#E0D3EC"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M66 202 V116 C66 72 121 38 190 38 C259 38 314 72 314 116 V202"
            stroke="#F5C84C"
            strokeWidth="1.25"
            strokeDasharray="4 6"
            opacity={0.7}
            fill="none"
          />

          <Ellipse cx="190" cy="204" rx="126" ry="9" fill="#E9DFF2" opacity={0.55} />

          <G opacity={0.85}>
            <Circle cx="84" cy="70" r="4" fill="#F5C84C" opacity={0.7} />
            <Circle cx="77" cy="76" r="2.6" fill="#E889AA" opacity={0.7} />
            <Circle cx="296" cy="70" r="4" fill="#F5C84C" opacity={0.7} />
            <Circle cx="303" cy="76" r="2.6" fill="#E889AA" opacity={0.7} />
          </G>
        </Svg>

        {/* Layer 2: Groom (Left — Cream Sherwani, Lavender Stole & Purple Kulla Turban) */}
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: groomTranslateX }] }]}
          pointerEvents="none"
        >
          <Svg viewBox="0 0 380 230" width="100%" height="100%">
            <Defs>
              <LinearGradient id="rnSherwaniGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFFDF7" />
                <Stop offset="100%" stopColor="#F6EFE2" />
              </LinearGradient>
              <LinearGradient id="rnGoldTrimGroom" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#F5C84C" />
                <Stop offset="100%" stopColor="#D69E1F" />
              </LinearGradient>
            </Defs>

            <Ellipse cx="132" cy="203" rx="31" ry="5.5" fill="#29243A" opacity={0.09} />

            {/* Sherwani Body */}
            <Path
              d="M106 146 C106 130 118 122 132 122 C146 122 158 130 158 146 L163 196 C163 200 159 202 154 202 H110 C105 202 101 200 101 196 Z"
              fill="url(#rnSherwaniGrad)"
              stroke="#DFD4E8"
              strokeWidth="1.6"
            />

            {/* Collar & Golden Placket */}
            <Path
              d="M123 122 Q132 128 141 122 L139 130 Q132 135 125 130 Z"
              fill="url(#rnGoldTrimGroom)"
            />
            <Line x1="132" y1="131" x2="132" y2="196" stroke="#E5C05C" strokeWidth="1.4" />
            <Circle cx="132" cy="142" r="1.8" fill="#D69E1F" />
            <Circle cx="132" cy="154" r="1.8" fill="#D69E1F" />
            <Circle cx="132" cy="166" r="1.8" fill="#D69E1F" />

            {/* Lavender & Gold Wedding Stole */}
            <Path
              d="M111 132 C104 146 105 166 114 182 C118 175 121 155 121 134 Z"
              fill="#E9DFF2"
              stroke="#C9B4DF"
              strokeWidth="1.2"
            />
            <Path
              d="M109 138 C105 150 106 165 113 177"
              stroke="#F5C84C"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
            />

            {/* Arm & Hand */}
            <Path
              d="M153 136 C163 145 164 159 156 169"
              stroke="#F6EFE2"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M153 136 C163 145 164 159 156 169"
              stroke="#DFD4E8"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="155" cy="171" r="4.5" fill="#F2C8AA" />

            {/* Neck, Head & Ears */}
            <Rect x="126.5" y="113" width="11" height="11" rx="5" fill="#E8B999" />
            <Circle cx="132" cy="96" r="22" fill="#F5CCB0" />
            <Circle cx="110" cy="97" r="3.8" fill="#EDBE9E" />
            <Circle cx="154" cy="97" r="3.8" fill="#EDBE9E" />

            {/* Hair & Beard */}
            <Path
              d="M112 92 C112 78 122 73 132 73 C142 73 152 78 152 92 C148 84 140 81 132 81 C124 81 116 84 112 92 Z"
              fill="#322842"
            />
            <Path
              d="M113 102 C115 114 123 119 132 119 C141 119 149 114 151 102 C147 109 141 113 132 113 C123 113 117 109 113 102 Z"
              fill="#3B314D"
              opacity={0.88}
            />

            {/* Face */}
            <Path d="M120 91 Q124 88.5 128 91" stroke="#322842" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <Path d="M136 91 Q140 88.5 144 91" stroke="#322842" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <Circle cx="124" cy="96.5" r="2.2" fill="#29243A" />
            <Circle cx="124.8" cy="95.7" r="0.7" fill="#FFFFFF" />
            <Circle cx="140" cy="96.5" r="2.2" fill="#29243A" />
            <Circle cx="140.8" cy="95.7" r="0.7" fill="#FFFFFF" />
            <Ellipse cx="118.5" cy="102" rx="3.5" ry="2" fill="#F09EB0" opacity={0.5} />
            <Ellipse cx="145.5" cy="102" rx="3.5" ry="2" fill="#F09EB0" opacity={0.5} />
            <Path d="M127.5 104.5 Q132 108.5 136.5 104.5" stroke="#8C4A4A" strokeWidth="1.6" strokeLinecap="round" fill="none" />

            {/* Turban (Kulla / Pagri) & Golden Kalgi */}
            <Path
              d="M108 86 C108 69 119 60 132 60 C145 60 156 69 156 86 C147 80 117 80 108 86 Z"
              fill="#6941A5"
            />
            <Path
              d="M111 82 C121 73 142 73 153 82"
              stroke="#E9DFF2"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity={0.75}
              fill="none"
            />
            <Path
              d="M114 75 C124 68 140 68 150 75"
              stroke="#F5C84C"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
            <Path d="M132 62 C132 52 138 48 141 51 C138 55 135 58 134 62 Z" fill="#F5C84C" />
            <Circle cx="132" cy="64" r="3.4" fill="#F5C84C" stroke="#FFFDF9" strokeWidth="1.2" />
          </Svg>
        </Animated.View>

        {/* Layer 3: Bride (Right — Blush-Lavender Bridal Lehenga & Dupatta) */}
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: brideTranslateX }] }]}
          pointerEvents="none"
        >
          <Svg viewBox="0 0 380 230" width="100%" height="100%">
            <Defs>
              <LinearGradient id="rnBrideDressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#F6C9D8" />
                <Stop offset="55%" stopColor="#E9DFF2" />
                <Stop offset="100%" stopColor="#DFC9E8" />
              </LinearGradient>
              <LinearGradient id="rnDupattaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FCE7EE" stopOpacity="0.92" />
                <Stop offset="100%" stopColor="#E9DFF2" stopOpacity="0.88" />
              </LinearGradient>
              <LinearGradient id="rnGoldTrimBride" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#F5C84C" />
                <Stop offset="100%" stopColor="#D69E1F" />
              </LinearGradient>
            </Defs>

            <Ellipse cx="248" cy="203" rx="33" ry="5.5" fill="#29243A" opacity={0.09} />

            {/* Flowing Bridal Dupatta */}
            <Path
              d="M226 84 C216 106 210 144 212 192 C226 198 270 198 286 192 C288 144 282 106 270 84 C264 66 232 66 226 84 Z"
              fill="url(#rnDupattaGrad)"
              stroke="#E2C7DE"
              strokeWidth="1.4"
            />

            {/* Bridal Lehenga */}
            <Path
              d="M228 138 C230 125 239 121 248 121 C257 121 266 125 268 138 L280 196 C280 200 276 202 271 202 H225 C220 202 216 200 216 196 Z"
              fill="url(#rnBrideDressGrad)"
              stroke="#D9B7D6"
              strokeWidth="1.5"
            />

            {/* Golden Bridal Embroidery Trim */}
            <Path
              d="M237 123 Q248 132 259 123"
              stroke="url(#rnGoldTrimBride)"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M220 191 Q248 197 276 191"
              stroke="url(#rnGoldTrimBride)"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="248" cy="136" r="2" fill="#F5C84C" />
            <Circle cx="240" cy="144" r="1.5" fill="#F5C84C" />
            <Circle cx="256" cy="144" r="1.5" fill="#F5C84C" />

            <Path
              d="M227 132 C236 146 252 158 269 166"
              stroke="#F5C84C"
              strokeWidth="1.5"
              strokeDasharray="2 3"
              opacity={0.85}
              fill="none"
            />

            {/* Hand & Bangles */}
            <Path
              d="M228 137 C219 147 219 159 227 168"
              stroke="#F6C9D8"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="228" cy="170" r="4.2" fill="#F5CCB0" />
            <Line x1="224" y1="165" x2="230" y2="167" stroke="#F5C84C" strokeWidth="2.2" strokeLinecap="round" />

            {/* Neck & Necklace */}
            <Rect x="243" y="112" width="10" height="11" rx="5" fill="#EBBFA1" />
            <Path d="M240 121 Q248 126.5 256 121" stroke="#F5C84C" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Head & Hair */}
            <Circle cx="248" cy="96" r="21.5" fill="#F7D2B8" />
            <Path
              d="M228 94 C228 79 237 74 248 74 C259 74 268 79 268 94 C263 85 256 82 248 82 C240 82 233 85 228 94 Z"
              fill="#2E243D"
            />

            {/* Jhumka Earrings & Maang Tikka */}
            <Circle cx="227" cy="102" r="2.6" fill="#F5C84C" />
            <Circle cx="269" cy="102" r="2.6" fill="#F5C84C" />
            <Line x1="248" y1="74" x2="248" y2="83" stroke="#F5C84C" strokeWidth="1.4" />
            <Circle cx="248" cy="84.5" r="2.6" fill="#F5C84C" stroke="#FFFDF9" strokeWidth="0.8" />

            {/* Dupatta Crown Border */}
            <Path
              d="M225 90 C226 70 237 64 248 64 C259 64 270 70 271 90"
              stroke="#F5C84C"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />

            {/* Face */}
            <Path d="M236 92 Q240 89.5 244 92" stroke="#322842" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <Path d="M252 92 Q256 89.5 260 92" stroke="#322842" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <Circle cx="240" cy="97" r="2.2" fill="#29243A" />
            <Circle cx="240.8" cy="96.2" r="0.7" fill="#FFFFFF" />
            <Circle cx="256" cy="97" r="2.2" fill="#29243A" />
            <Circle cx="256.8" cy="96.2" r="0.7" fill="#FFFFFF" />
            <Ellipse cx="234.5" cy="102.5" rx="3.8" ry="2.1" fill="#F098B0" opacity={0.58} />
            <Ellipse cx="261.5" cy="102.5" rx="3.8" ry="2.1" fill="#F098B0" opacity={0.58} />
            <Path d="M244 105 Q248 108.5 252 105" stroke="#B5486A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>

        {/* Layer 4: Pulsing Golden-Rose Heart */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateY: heartTranslateY }, { scale: heartScale }] },
          ]}
          pointerEvents="none"
        >
          <Svg viewBox="0 0 380 230" width="100%" height="100%">
            <Defs>
              <LinearGradient id="rnHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#F5C84C" />
                <Stop offset="52%" stopColor="#E86B94" />
                <Stop offset="100%" stopColor="#C81E5A" />
              </LinearGradient>
            </Defs>
            <G transform="translate(190, 96)">
              <Circle cx="0" cy="0" r="22" fill="#F5C84C" opacity={0.18} />
              <Path
                d="M0 14 C-1.5 12.6 -16 2.5 -16 -6.5 C-16 -12.5 -11.4 -16.8 -6 -16.8 C-2.6 -16.8 0 -14.8 0 -12.2 C0 -14.8 2.6 -16.8 6 -16.8 C11.4 -16.8 16 -12.5 16 -6.5 C16 2.5 1.5 12.6 0 14 Z"
                fill="url(#rnHeartGrad)"
                stroke="#FFFDF9"
                strokeWidth="1.8"
              />
              <Path
                d="M-9.5 -8.5 C-9.5 -11.2 -7.2 -12.8 -5 -12.5"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity={0.7}
                fill="none"
              />
            </G>
          </Svg>
        </Animated.View>

        {/* Layer 5: Delicate Rising Sparkles */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: sparkleOpacity, transform: [{ translateY: sparkleTranslateY }] },
          ]}
          pointerEvents="none"
        >
          <Svg viewBox="0 0 380 230" width="100%" height="100%">
            <Path
              d="M174 68 L175.6 71.8 L179.4 73.4 L175.6 75 L174 78.8 L172.4 75 L168.6 73.4 L172.4 71.8 Z"
              fill="#F5C84C"
            />
            <Path
              d="M207 62 L208.3 65.2 L211.5 66.5 L208.3 67.8 L207 71 L205.7 67.8 L202.5 66.5 L205.7 65.2 Z"
              fill="#E889AA"
            />
            <Circle cx="190" cy="54" r="2.3" fill="#B592DC" />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 14,
    shadowColor: '#6B2F8F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
    overflow: 'hidden',
  },
  stage: {
    width: '100%',
    aspectRatio: 380 / 230,
    position: 'relative',
  },
});
