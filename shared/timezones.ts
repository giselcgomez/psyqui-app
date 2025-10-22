// Common timezones for Latin America and beyond
// Organized by region for better UX

export const TIMEZONE_OPTIONS = [
  {
    label: "México",
    options: [
      { value: "America/Mexico_City", label: "Ciudad de México (Centro)" },
      { value: "America/Tijuana", label: "Tijuana (Pacífico)" },
      { value: "America/Mazatlan", label: "Mazatlán (Montaña)" },
      { value: "America/Cancun", label: "Cancún (Este)" },
    ]
  },
  {
    label: "América Central",
    options: [
      { value: "America/Guatemala", label: "Guatemala" },
      { value: "America/El_Salvador", label: "El Salvador" },
      { value: "America/Tegucigalpa", label: "Honduras" },
      { value: "America/Managua", label: "Nicaragua" },
      { value: "America/Costa_Rica", label: "Costa Rica" },
      { value: "America/Panama", label: "Panamá" },
    ]
  },
  {
    label: "Caribe",
    options: [
      { value: "America/Havana", label: "Cuba" },
      { value: "America/Santo_Domingo", label: "República Dominicana" },
      { value: "America/Puerto_Rico", label: "Puerto Rico" },
    ]
  },
  {
    label: "América del Sur",
    options: [
      { value: "America/Bogota", label: "Colombia" },
      { value: "America/Caracas", label: "Venezuela" },
      { value: "America/Guayaquil", label: "Ecuador" },
      { value: "America/Lima", label: "Perú" },
      { value: "America/La_Paz", label: "Bolivia" },
      { value: "America/Santiago", label: "Chile" },
      { value: "America/Argentina/Buenos_Aires", label: "Argentina" },
      { value: "America/Montevideo", label: "Uruguay" },
      { value: "America/Asuncion", label: "Paraguay" },
      { value: "America/Sao_Paulo", label: "Brasil (São Paulo)" },
    ]
  },
  {
    label: "Estados Unidos (Principal)",
    options: [
      { value: "America/New_York", label: "Nueva York (Este)" },
      { value: "America/Chicago", label: "Chicago (Centro)" },
      { value: "America/Denver", label: "Denver (Montaña)" },
      { value: "America/Los_Angeles", label: "Los Ángeles (Pacífico)" },
    ]
  },
  {
    label: "Europa (Principal)",
    options: [
      { value: "Europe/Madrid", label: "España" },
      { value: "Europe/Paris", label: "Francia" },
      { value: "Europe/London", label: "Reino Unido" },
      { value: "Europe/Berlin", label: "Alemania" },
    ]
  },
];

// Flatten all options for validation
export const ALL_TIMEZONES = TIMEZONE_OPTIONS.flatMap(group => 
  group.options.map(opt => opt.value)
);
