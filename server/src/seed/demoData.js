// DEMONSTRATION DATA ONLY.
// All locations are fictional, carry "(DEMO)" in their names, and their reports are
// illustrative. They do not represent real businesses, and are not genuine community reports.
// Replace them with verified locations and genuine reports as the platform grows.

export const demoLocations = [
  { key: 'bank1', name: 'Demo Savings Bank – Sabon Gari Branch (DEMO)', category: 'bank', area: 'Sabon Gari', address: 'Demo Road, Sabon Gari', lat: 11.9988, lng: 8.5202 },
  { key: 'bank2', name: 'Demo Commercial Bank – Kofar Mata Branch (DEMO)', category: 'bank', area: 'Kofar Mata', address: 'Demo Street, Kofar Mata', lat: 11.9614, lng: 8.5252 },
  { key: 'bank3', name: 'Demo Microfinance – Nassarawa Branch (DEMO)', category: 'bank', area: 'Nassarawa', address: 'Demo Avenue, Nassarawa', lat: 11.9952, lng: 8.5036 },
  { key: 'fuel1', name: 'Demo Fuel Station A – Zoo Road (DEMO)', category: 'fuel', area: 'Zoo Road', address: 'Demo Junction, Zoo Road', lat: 11.9840, lng: 8.5170 },
  { key: 'fuel2', name: 'Demo Fuel Station B – Hotoro (DEMO)', category: 'fuel', area: 'Hotoro', address: 'Demo Corner, Hotoro', lat: 12.0240, lng: 8.5530 },
  { key: 'fuel3', name: 'Demo Fuel Station C – Bompai (DEMO)', category: 'fuel', area: 'Bompai', address: 'Demo Route, Bompai', lat: 11.9700, lng: 8.5560 },
  { key: 'pharm1', name: 'Demo Pharmacy – Kofar Nassarawa (DEMO)', category: 'pharmacy', area: 'Kofar Nassarawa', address: 'Demo Lane, Kofar Nassarawa', lat: 11.9930, lng: 8.5100 },
  { key: 'pharm2', name: 'Demo Pharmacy – Tarauni (DEMO)', category: 'pharmacy', area: 'Tarauni', address: 'Demo Plaza, Tarauni', lat: 11.9780, lng: 8.5450 },
  { key: 'hosp1', name: 'Demo General Clinic – Fagge (DEMO)', category: 'hospital', area: 'Fagge', address: 'Demo Road, Fagge', lat: 12.0010, lng: 8.5440 },
  { key: 'hosp2', name: 'Demo Health Centre – Gwale (DEMO)', category: 'hospital', area: 'Gwale', address: 'Demo Way, Gwale', lat: 11.9670, lng: 8.5190 }
];

// Each scenario: [queueLevel, estimatedWaitMinutes or null, minutesAgo, contributorLabel]
// Contributor labels are distinct so the trust engine can count them as independent.
export const demoScenarios = {
  bank1: [
    ['long', 90, 10, 'a'], ['long', 75, 25, 'b'], ['long', 100, 40, 'c'], ['moderate', 50, 70, 'd']
  ],
  bank2: [['short', 10, 15, 'a'], ['short', 5, 35, 'b']],
  bank3: [['moderate', 40, 200, 'a']],           // old report, will show as expired/low
  fuel1: [['long', 60, 20, 'a'], ['long', 45, 30, 'b'], ['moderate', 30, 50, 'c'], ['long', 70, 55, 'd']],
  fuel2: [['short', 5, 20, 'a'], ['moderate', 20, 40, 'b'], ['short', 10, 65, 'c'], ['short', 8, 80, 'd']],
  fuel3: [['moderate', 25, 30, 'a'], ['long', 55, 45, 'b']], // conflicting, shows low confidence
  pharm1: [['moderate', 15, 25, 'a']],
  pharm2: [['short', 5, 15, 'a'], ['short', 0, 30, 'b'], ['short', 5, 50, 'c']],
  hosp1: [['long', 120, 35, 'a'], ['long', 90, 60, 'b'], ['long', 110, 85, 'c'], ['long', 100, 100, 'd']],
  hosp2: [['moderate', 45, 40, 'a'], ['short', 15, 55, 'b']]
};
