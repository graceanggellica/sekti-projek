export const CustomAILogo = ({ size = 26, isDark = false }) => (
  <img
    src="/logo/sektibaru.png"
    alt="AI Assistant"
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      filter: isDark
        ? "drop-shadow(0px 0px 12px rgba(16, 185, 129, 0.8))"
        : "drop-shadow(0px 3px 10px rgba(16, 185, 129, 0.4))",
      transition: "all 0.3s ease",
      objectFit: "cover"
    }}
  />
);

