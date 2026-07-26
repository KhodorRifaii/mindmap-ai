import Svg, { Path, Circle } from "react-native-svg";

export default function TutorIcon({
  size = 24,
  color = "#ffffff",
  strokeWidth = 2,
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.5C4 7.46 6.64 5 9.9 5h4.2C17.36 5 20 7.46 20 10.5S17.36 16 14.1 16h-2.05l-2.62 2.42a.5.5 0 0 1-.84-.37V16H9.9C6.64 16 4 13.54 4 10.5Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Circle cx="9.5" cy="10" r="1.15" fill={color} />
      <Circle cx="14.5" cy="10" r="1.15" fill={color} />
      <Path
        d="M9.5 12.4c.6.8 1.5 1.3 2.5 1.3s1.9-.5 2.5-1.3"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Path
        d="M19 2.5c.15 1.2.8 1.85 2 2-1.2.15-1.85.8-2 2-.15-1.2-.8-1.85-2-2 1.2-.15 1.85-.8 2-2Z"
        fill={color}
      />
      <Path
        d="M21.5 6c.1.7.5 1.1 1.2 1.2-.7.1-1.1.5-1.2 1.2-.1-.7-.5-1.1-1.2-1.2.7-.1 1.1-.5 1.2-1.2Z"
        fill={color}
      />
    </Svg>
  );
}