import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

/** Local vector artwork: crisp at every size and available offline. */
export default function CafeIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 220" accessible={false}>
      <Rect width="360" height="220" fill="#F7EBCB" />
      <Circle cx="280" cy="70" r="106" fill="#EBDDAD" />
      <Path d="M0 175 Q180 120 360 180 V220 H0Z" fill="#DFCCA1" />
      <Ellipse cx="191" cy="182" rx="104" ry="18" fill="#C3AC78" opacity=".4" />
      <Ellipse cx="178" cy="173" rx="85" ry="18" fill="#FFF8E6" />
      <Path d="M232 106 C288 90 288 158 236 153" fill="none" stroke="#FFF8E6" strokeWidth="15" />
      <Path d="M111 104 H246 L235 151 Q227 180 180 181 Q133 180 124 151Z" fill="#FFF8E6" />
      <Ellipse cx="179" cy="104" rx="68" ry="22" fill="#E0CDA7" />
      <Ellipse cx="179" cy="105" rx="58" ry="16" fill="#74472C" />
      <Path d="M179 115 C147 102 159 92 179 102 C200 88 212 104 179 115Z" fill="#F7EBCB" />
      <G fill="none" stroke="#AB8855" strokeWidth="3" strokeLinecap="round" opacity=".6">
        <Path d="M165 76 C149 60 178 53 167 36" />
        <Path d="M191 72 C177 56 205 45 193 26" />
      </G>
      <G stroke="#476344" strokeWidth="2" fill="#476344">
        <Path d="M22 192 Q47 130 59 70" fill="none" />
        <Ellipse cx="39" cy="150" rx="7" ry="19" transform="rotate(-40 39 150)" />
        <Ellipse cx="54" cy="130" rx="7" ry="19" transform="rotate(38 54 130)" />
        <Ellipse cx="48" cy="103" rx="6" ry="17" transform="rotate(-36 48 103)" />
        <Ellipse cx="64" cy="82" rx="6" ry="16" transform="rotate(35 64 82)" />
      </G>
      <G fill="#B97C60">
        <Circle cx="304" cy="137" r="10" /><Circle cx="323" cy="137" r="10" />
        <Circle cx="299" cy="154" r="10" /><Circle cx="326" cy="154" r="10" />
        <Circle cx="313" cy="164" r="10" />
      </G>
      <Circle cx="313" cy="148" r="9" fill="#E7C56A" />
    </Svg>
  );
}
