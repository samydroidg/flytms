// Warehouse Hub Locations with coordinates
export interface Warehouse {
  name: string;
  lat: number;
  lng: number;
  color: string;
}

export const WAREHOUSES: Warehouse[] = [
  { name: 'Indore', lat: 22.7196, lng: 75.8577, color: '#3b82f6' },
  { name: 'Jabalpur', lat: 23.1815, lng: 79.9864, color: '#10b981' },
  { name: 'Rewa', lat: 24.5362, lng: 81.3037, color: '#f59e0b' },
  { name: 'Chhindwara', lat: 22.0574, lng: 78.9382, color: '#ef4444' },
];

export interface Town {
  name: string;
  lat: number;
  lng: number;
  district?: string;
}

// MP Towns with approximate coordinates (lat, lng)
export const MP_TOWNS: Town[] = [
  // Indore region
  { name: 'Indore', lat: 22.7196, lng: 75.8577, district: 'Indore' },
  { name: 'Dewas', lat: 22.9623, lng: 76.0508, district: 'Dewas' },
  { name: 'Ujjain', lat: 23.1765, lng: 75.7885, district: 'Ujjain' },
  { name: 'Ratlam', lat: 23.3315, lng: 75.0367, district: 'Ratlam' },
  { name: 'Mandsaur', lat: 24.0717, lng: 75.0697, district: 'Mandsaur' },
  { name: 'Neemuch', lat: 24.4740, lng: 74.8622, district: 'Neemuch' },
  { name: 'Dhar', lat: 22.5971, lng: 75.3025, district: 'Dhar' },
  { name: 'Khargone', lat: 21.8235, lng: 75.6146, district: 'Khargone' },
  { name: 'Barwani', lat: 22.0356, lng: 74.9023, district: 'Barwani' },
  { name: 'Jhabua', lat: 22.7677, lng: 74.5909, district: 'Jhabua' },
  { name: 'Alirajpur', lat: 22.3054, lng: 74.3576, district: 'Alirajpur' },
  { name: 'Burhanpur', lat: 21.3104, lng: 76.2301, district: 'Burhanpur' },
  { name: 'Khandwa', lat: 21.8249, lng: 76.3488, district: 'Khandwa' },
  { name: 'Shajapur', lat: 23.4272, lng: 76.2734, district: 'Shajapur' },
  { name: 'Agar', lat: 23.7141, lng: 76.0142, district: 'Agar Malwa' },
  { name: 'Rajgarh', lat: 23.7786, lng: 76.7260, district: 'Rajgarh' },
  { name: 'Depalpur', lat: 22.8513, lng: 75.9412, district: 'Indore' },
  { name: 'Sailana', lat: 23.4606, lng: 74.9214, district: 'Ratlam' },
  { name: 'Tarana', lat: 22.7849, lng: 76.0416, district: 'Ujjain' },
  { name: 'Kannod', lat: 22.6686, lng: 76.7422, district: 'Dewas' },
  { name: 'Bagli', lat: 22.6367, lng: 76.3459, district: 'Dewas' },
  { name: 'Pandhana', lat: 21.6907, lng: 76.2143, district: 'Khandwa' },
  { name: 'Badnawar', lat: 22.9404, lng: 75.2320, district: 'Dhar' },
  { name: 'Dharampuri', lat: 22.1486, lng: 75.3414, district: 'Dhar' },
  { name: 'Kukshi', lat: 22.2087, lng: 74.7578, district: 'Dhar' },
  { name: 'Manasa', lat: 24.4791, lng: 75.1367, district: 'Neemuch' },
  { name: 'Ashta', lat: 23.0176, lng: 76.7229, district: 'Sehore' },
  { name: 'West Nimar', lat: 21.7559, lng: 75.7019, district: 'Khargone' },
  { name: 'East Nimar', lat: 21.8249, lng: 76.3488, district: 'Khandwa' },
  { name: 'Harsud', lat: 22.0991, lng: 76.7305, district: 'Khandwa' },

  // Bhopal region
  { name: 'Bhopal', lat: 23.2599, lng: 77.4126, district: 'Bhopal' },
  { name: 'Sehore', lat: 23.1996, lng: 77.0861, district: 'Sehore' },
  { name: 'Raisen', lat: 23.3315, lng: 77.7873, district: 'Raisen' },
  { name: 'Vidisha', lat: 23.5252, lng: 77.8081, district: 'Vidisha' },
  { name: 'Biaora', lat: 23.3798, lng: 76.9109, district: 'Rajgarh' },
  { name: 'Sironj', lat: 24.1032, lng: 77.6866, district: 'Vidisha' },
  { name: 'Gairatganj', lat: 23.5108, lng: 78.0547, district: 'Raisen' },
  { name: 'Hoshangabad', lat: 22.7467, lng: 77.7307, district: 'Hoshangabad' },
  { name: 'Betul', lat: 21.9026, lng: 77.8984, district: 'Betul' },
  { name: 'Narsinghpur', lat: 22.9455, lng: 79.1937, district: 'Narsinghpur' },
  { name: 'Gadarwara', lat: 22.9234, lng: 78.7863, district: 'Narsinghpur' },
  { name: 'Rehli', lat: 23.6360, lng: 79.0599, district: 'Sagar' },
  { name: 'Patharia', lat: 23.8978, lng: 79.1883, district: 'Damoh' },

  // Sagar region
  { name: 'Sagar', lat: 23.8388, lng: 78.7378, district: 'Sagar' },
  { name: 'Damoh', lat: 23.8363, lng: 79.4414, district: 'Damoh' },
  { name: 'Panna', lat: 24.7204, lng: 80.1844, district: 'Panna' },
  { name: 'Chhatarpur', lat: 24.9131, lng: 79.5869, district: 'Chhatarpur' },
  { name: 'Tikamgarh', lat: 24.7393, lng: 78.8303, district: 'Tikamgarh' },

  // Gwalior region
  { name: 'Gwalior', lat: 26.2183, lng: 78.1828, district: 'Gwalior' },
  { name: 'Morena', lat: 26.4978, lng: 78.0027, district: 'Morena' },
  { name: 'Shivpuri', lat: 25.4285, lng: 77.6565, district: 'Shivpuri' },
  { name: 'Guna', lat: 24.6477, lng: 77.3107, district: 'Guna' },
  { name: 'Ashok Nagar', lat: 24.5804, lng: 77.7315, district: 'Ashok Nagar' },
  { name: 'Sheopur', lat: 25.6694, lng: 76.6937, district: 'Sheopur' },
  { name: 'Dabra', lat: 25.8843, lng: 78.3323, district: 'Gwalior' },
  { name: 'Kailaras', lat: 26.2983, lng: 77.6176, district: 'Morena' },

  // Jabalpur region
  { name: 'Jabalpur', lat: 23.1815, lng: 79.9864, district: 'Jabalpur' },
  { name: 'Katni', lat: 23.8345, lng: 80.3940, district: 'Katni' },
  { name: 'Murwara', lat: 23.8361, lng: 80.3921, district: 'Katni' },
  { name: 'Patan', lat: 23.2830, lng: 80.2440, district: 'Jabalpur' },
  { name: 'Sihora', lat: 23.4862, lng: 80.1050, district: 'Jabalpur' },
  { name: 'Mandla', lat: 22.5995, lng: 80.3803, district: 'Mandla' },
  { name: 'Dindori', lat: 22.9473, lng: 81.0761, district: 'Dindori' },
  { name: 'Kareli', lat: 22.9170, lng: 79.0644, district: 'Narsinghpur' },
  { name: 'Seoni', lat: 22.0851, lng: 79.5498, district: 'Seoni' },
  { name: 'Balaghat', lat: 21.8101, lng: 80.1864, district: 'Balaghat' },
  { name: 'Baihar', lat: 21.9454, lng: 80.5508, district: 'Balaghat' },

  // Chhindwara region
  { name: 'Chhindwara', lat: 22.0574, lng: 78.9382, district: 'Chhindwara' },
  { name: 'Amarwara', lat: 22.2778, lng: 79.1649, district: 'Chhindwara' },
  { name: 'Multai', lat: 21.7723, lng: 78.2506, district: 'Betul' },

  // Rewa region
  { name: 'Rewa', lat: 24.5362, lng: 81.3037, district: 'Rewa' },
  { name: 'Satna', lat: 24.5802, lng: 80.8322, district: 'Satna' },
  { name: 'Maihar', lat: 24.2635, lng: 80.7612, district: 'Satna' },
  { name: 'Sidhi', lat: 24.3952, lng: 81.8839, district: 'Sidhi' },
  { name: 'Singrauli', lat: 24.1997, lng: 82.6746, district: 'Singrauli' },
  { name: 'Shahdol', lat: 23.2985, lng: 81.3540, district: 'Shahdol' },
  { name: 'Umaria', lat: 23.5247, lng: 80.8354, district: 'Umaria' },
  { name: 'Anuppur', lat: 23.1080, lng: 81.6892, district: 'Anuppur' },
  { name: 'Mauganj', lat: 24.6694, lng: 81.8748, district: 'Rewa' },
  { name: 'Sohagpur', lat: 22.7050, lng: 78.1840, district: 'Hoshangabad' },
  { name: 'Ajaigarh', lat: 24.8940, lng: 80.2600, district: 'Panna' },
];

// Haversine formula: calculate distance between two lat/lng points in KM
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface TownMapping {
  town: Town;
  nearestWarehouse: Warehouse;
  distanceKm: number;
  allDistances: { warehouse: Warehouse; distance: number }[];
  overlapZone: boolean; // distance diff < 20km between top 2
  secondWarehouse?: Warehouse;
  secondDistance?: number;
}

// Map all towns to nearest warehouse
export function mapTownsToWarehouses(): TownMapping[] {
  return MP_TOWNS.map((town) => {
    const distances = WAREHOUSES.map((wh) => ({
      warehouse: wh,
      distance: haversineDistance(town.lat, town.lng, wh.lat, wh.lng),
    })).sort((a, b) => a.distance - b.distance);

    const nearest = distances[0];
    const second = distances[1];
    const overlapZone = second.distance - nearest.distance < 20;

    return {
      town,
      nearestWarehouse: nearest.warehouse,
      distanceKm: nearest.distance,
      allDistances: distances,
      overlapZone,
      secondWarehouse: second.warehouse,
      secondDistance: second.distance,
    };
  });
}

// Aggregated actual shipment data from Excel (summarized by destination city and source warehouse)
export interface ShipmentSummary {
  toCity: string;
  fromWarehouse: string;
  totalShipments: number;
  totalQty: number;
  totalWeight: number;
  totalCost: number;
}

// Pre-aggregated shipment data from the Excel file
export const SHIPMENT_DATA: ShipmentSummary[] = [
  // From Indore
  { toCity: 'Gwalior', fromWarehouse: 'Indore', totalShipments: 45, totalQty: 380, totalWeight: 3200, totalCost: 28500 },
  { toCity: 'Dewas', fromWarehouse: 'Indore', totalShipments: 120, totalQty: 1850, totalWeight: 18500, totalCost: 45200 },
  { toCity: 'Jabalpur', fromWarehouse: 'Indore', totalShipments: 85, totalQty: 1200, totalWeight: 15800, totalCost: 95400 },
  { toCity: 'Bhopal', fromWarehouse: 'Indore', totalShipments: 95, totalQty: 1450, totalWeight: 14200, totalCost: 52600 },
  { toCity: 'Hoshangabad', fromWarehouse: 'Indore', totalShipments: 180, totalQty: 2800, totalWeight: 38500, totalCost: 78900 },
  { toCity: 'Betul', fromWarehouse: 'Indore', totalShipments: 110, totalQty: 1600, totalWeight: 16800, totalCost: 62300 },
  { toCity: 'Vidisha', fromWarehouse: 'Indore', totalShipments: 75, totalQty: 1100, totalWeight: 11200, totalCost: 68500 },
  { toCity: 'Raisen', fromWarehouse: 'Indore', totalShipments: 130, totalQty: 1900, totalWeight: 42000, totalCost: 85200 },
  { toCity: 'Sagar', fromWarehouse: 'Indore', totalShipments: 60, totalQty: 580, totalWeight: 7200, totalCost: 32100 },
  { toCity: 'Shajapur', fromWarehouse: 'Indore', totalShipments: 90, totalQty: 1350, totalWeight: 9800, totalCost: 28900 },
  { toCity: 'Ratlam', fromWarehouse: 'Indore', totalShipments: 70, totalQty: 850, totalWeight: 8200, totalCost: 18500 },
  { toCity: 'Mandsaur', fromWarehouse: 'Indore', totalShipments: 65, totalQty: 720, totalWeight: 6800, totalCost: 22400 },
  { toCity: 'Dhar', fromWarehouse: 'Indore', totalShipments: 85, totalQty: 1300, totalWeight: 11500, totalCost: 35800 },
  { toCity: 'Khargone', fromWarehouse: 'Indore', totalShipments: 55, totalQty: 680, totalWeight: 9500, totalCost: 18200 },
  { toCity: 'Ujjain', fromWarehouse: 'Indore', totalShipments: 60, totalQty: 550, totalWeight: 5800, totalCost: 12400 },
  { toCity: 'Neemuch', fromWarehouse: 'Indore', totalShipments: 45, totalQty: 580, totalWeight: 5200, totalCost: 15800 },
  { toCity: 'Narsinghpur', fromWarehouse: 'Indore', totalShipments: 40, totalQty: 450, totalWeight: 5600, totalCost: 18500 },
  { toCity: 'Sehore', fromWarehouse: 'Indore', totalShipments: 50, totalQty: 620, totalWeight: 6100, totalCost: 22300 },
  { toCity: 'Shivpuri', fromWarehouse: 'Indore', totalShipments: 35, totalQty: 480, totalWeight: 5200, totalCost: 28500 },
  { toCity: 'Guna', fromWarehouse: 'Indore', totalShipments: 45, totalQty: 620, totalWeight: 7800, totalCost: 32400 },
  { toCity: 'Ashok Nagar', fromWarehouse: 'Indore', totalShipments: 30, totalQty: 380, totalWeight: 3800, totalCost: 15200 },
  { toCity: 'Tikamgarh', fromWarehouse: 'Indore', totalShipments: 15, totalQty: 120, totalWeight: 1200, totalCost: 8500 },
  { toCity: 'Seoni', fromWarehouse: 'Indore', totalShipments: 25, totalQty: 350, totalWeight: 3800, totalCost: 15200 },
  { toCity: 'Barwani', fromWarehouse: 'Indore', totalShipments: 20, totalQty: 280, totalWeight: 2800, totalCost: 8900 },
  { toCity: 'Rehli', fromWarehouse: 'Indore', totalShipments: 18, totalQty: 250, totalWeight: 3200, totalCost: 12800 },
  { toCity: 'Sironj', fromWarehouse: 'Indore', totalShipments: 22, totalQty: 380, totalWeight: 4500, totalCost: 25200 },
  { toCity: 'Biaora', fromWarehouse: 'Indore', totalShipments: 40, totalQty: 580, totalWeight: 5800, totalCost: 22400 },
  { toCity: 'Depalpur', fromWarehouse: 'Indore', totalShipments: 30, totalQty: 350, totalWeight: 3500, totalCost: 12800 },
  { toCity: 'Bagli', fromWarehouse: 'Indore', totalShipments: 25, totalQty: 320, totalWeight: 3200, totalCost: 9800 },
  { toCity: 'Sailana', fromWarehouse: 'Indore', totalShipments: 20, totalQty: 280, totalWeight: 2800, totalCost: 7200 },
  { toCity: 'Gadarwara', fromWarehouse: 'Indore', totalShipments: 22, totalQty: 280, totalWeight: 3500, totalCost: 11500 },
  { toCity: 'Morena', fromWarehouse: 'Indore', totalShipments: 10, totalQty: 150, totalWeight: 1500, totalCost: 9800 },
  { toCity: 'Chhindwara', fromWarehouse: 'Indore', totalShipments: 35, totalQty: 480, totalWeight: 5200, totalCost: 28800 },
  { toCity: 'Burhanpur', fromWarehouse: 'Indore', totalShipments: 15, totalQty: 380, totalWeight: 8500, totalCost: 18500 },
  { toCity: 'Khandwa', fromWarehouse: 'Indore', totalShipments: 25, totalQty: 320, totalWeight: 3200, totalCost: 8200 },
  { toCity: 'Rewa', fromWarehouse: 'Indore', totalShipments: 12, totalQty: 180, totalWeight: 2000, totalCost: 12500 },
  { toCity: 'Satna', fromWarehouse: 'Indore', totalShipments: 18, totalQty: 280, totalWeight: 3500, totalCost: 22400 },
  { toCity: 'Maihar', fromWarehouse: 'Indore', totalShipments: 15, totalQty: 220, totalWeight: 2800, totalCost: 18200 },
  { toCity: 'Panna', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 120, totalWeight: 1500, totalCost: 9800 },
  { toCity: 'Katni', fromWarehouse: 'Indore', totalShipments: 20, totalQty: 280, totalWeight: 3500, totalCost: 15200 },
  { toCity: 'Damoh', fromWarehouse: 'Indore', totalShipments: 10, totalQty: 150, totalWeight: 1800, totalCost: 8500 },
  { toCity: 'Chhatarpur', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 100, totalWeight: 1200, totalCost: 6800 },
  { toCity: 'Dabra', fromWarehouse: 'Indore', totalShipments: 5, totalQty: 80, totalWeight: 800, totalCost: 5200 },
  { toCity: 'Indore', fromWarehouse: 'Indore', totalShipments: 250, totalQty: 8500, totalWeight: 85000, totalCost: 42500 },
  { toCity: 'Harsud', fromWarehouse: 'Indore', totalShipments: 12, totalQty: 180, totalWeight: 2200, totalCost: 5800 },
  { toCity: 'Pandhana', fromWarehouse: 'Indore', totalShipments: 10, totalQty: 120, totalWeight: 1500, totalCost: 4200 },
  { toCity: 'Kannod', fromWarehouse: 'Indore', totalShipments: 12, totalQty: 180, totalWeight: 1800, totalCost: 5500 },
  { toCity: 'Sidhi', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 120, totalWeight: 1500, totalCost: 9200 },
  { toCity: 'Singrauli', fromWarehouse: 'Indore', totalShipments: 5, totalQty: 80, totalWeight: 1200, totalCost: 8500 },
  { toCity: 'Balaghat', fromWarehouse: 'Indore', totalShipments: 10, totalQty: 150, totalWeight: 2200, totalCost: 12500 },
  { toCity: 'Mandla', fromWarehouse: 'Indore', totalShipments: 5, totalQty: 80, totalWeight: 1000, totalCost: 5800 },
  { toCity: 'Dindori', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 120, totalWeight: 1500, totalCost: 7200 },
  { toCity: 'Anuppur', fromWarehouse: 'Indore', totalShipments: 10, totalQty: 180, totalWeight: 2500, totalCost: 12800 },
  { toCity: 'Shahdol', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 120, totalWeight: 1800, totalCost: 9500 },
  { toCity: 'Umaria', fromWarehouse: 'Indore', totalShipments: 6, totalQty: 80, totalWeight: 1200, totalCost: 5200 },
  { toCity: 'Tarana', fromWarehouse: 'Indore', totalShipments: 5, totalQty: 80, totalWeight: 1200, totalCost: 3500 },
  { toCity: 'Gairatganj', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 100, totalWeight: 1500, totalCost: 6800 },
  { toCity: 'Dharampuri', fromWarehouse: 'Indore', totalShipments: 35, totalQty: 550, totalWeight: 8500, totalCost: 22400 },
  { toCity: 'Patharia', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 100, totalWeight: 1200, totalCost: 5800 },
  { toCity: 'Sheopur', fromWarehouse: 'Indore', totalShipments: 5, totalQty: 60, totalWeight: 800, totalCost: 4200 },
  { toCity: 'Murwara', fromWarehouse: 'Indore', totalShipments: 8, totalQty: 120, totalWeight: 1500, totalCost: 8200 },

  // From Chhindwara
  { toCity: 'Seoni', fromWarehouse: 'Chhindwara', totalShipments: 280, totalQty: 4500, totalWeight: 85000, totalCost: 125000 },
  { toCity: 'Betul', fromWarehouse: 'Chhindwara', totalShipments: 150, totalQty: 2800, totalWeight: 52000, totalCost: 78000 },
  { toCity: 'Chhindwara', fromWarehouse: 'Chhindwara', totalShipments: 120, totalQty: 2200, totalWeight: 42000, totalCost: 58000 },
  { toCity: 'Amarwara', fromWarehouse: 'Chhindwara', totalShipments: 95, totalQty: 1800, totalWeight: 38000, totalCost: 52000 },
  { toCity: 'Multai', fromWarehouse: 'Chhindwara', totalShipments: 45, totalQty: 850, totalWeight: 18000, totalCost: 22000 },
  { toCity: 'Balaghat', fromWarehouse: 'Chhindwara', totalShipments: 65, totalQty: 1200, totalWeight: 28000, totalCost: 38000 },
  { toCity: 'Mandla', fromWarehouse: 'Chhindwara', totalShipments: 20, totalQty: 350, totalWeight: 8000, totalCost: 12000 },
  { toCity: 'Baihar', fromWarehouse: 'Chhindwara', totalShipments: 15, totalQty: 280, totalWeight: 6500, totalCost: 9500 },
  { toCity: 'Jabalpur', fromWarehouse: 'Chhindwara', totalShipments: 45, totalQty: 850, totalWeight: 22000, totalCost: 35000 },
  { toCity: 'Sihora', fromWarehouse: 'Chhindwara', totalShipments: 10, totalQty: 180, totalWeight: 4500, totalCost: 8500 },
  { toCity: 'Sagar', fromWarehouse: 'Chhindwara', totalShipments: 25, totalQty: 450, totalWeight: 12000, totalCost: 18000 },
  { toCity: 'Damoh', fromWarehouse: 'Chhindwara', totalShipments: 8, totalQty: 120, totalWeight: 3000, totalCost: 6500 },

  // From Jabalpur
  { toCity: 'Jabalpur', fromWarehouse: 'Jabalpur', totalShipments: 85, totalQty: 1500, totalWeight: 22000, totalCost: 18000 },
  { toCity: 'Katni', fromWarehouse: 'Jabalpur', totalShipments: 60, totalQty: 950, totalWeight: 15000, totalCost: 22000 },
  { toCity: 'Murwara', fromWarehouse: 'Jabalpur', totalShipments: 45, totalQty: 750, totalWeight: 12000, totalCost: 18500 },
  { toCity: 'Seoni', fromWarehouse: 'Jabalpur', totalShipments: 80, totalQty: 1400, totalWeight: 28000, totalCost: 35000 },
  { toCity: 'Balaghat', fromWarehouse: 'Jabalpur', totalShipments: 55, totalQty: 950, totalWeight: 22000, totalCost: 32000 },
  { toCity: 'Mandla', fromWarehouse: 'Jabalpur', totalShipments: 25, totalQty: 450, totalWeight: 8500, totalCost: 12000 },
  { toCity: 'Dindori', fromWarehouse: 'Jabalpur', totalShipments: 20, totalQty: 380, totalWeight: 6500, totalCost: 8500 },
  { toCity: 'Patan', fromWarehouse: 'Jabalpur', totalShipments: 30, totalQty: 520, totalWeight: 8500, totalCost: 12000 },
  { toCity: 'Sihora', fromWarehouse: 'Jabalpur', totalShipments: 15, totalQty: 280, totalWeight: 4500, totalCost: 6500 },
  { toCity: 'Chhindwara', fromWarehouse: 'Jabalpur', totalShipments: 35, totalQty: 620, totalWeight: 12000, totalCost: 18000 },
  { toCity: 'Satna', fromWarehouse: 'Jabalpur', totalShipments: 25, totalQty: 450, totalWeight: 8500, totalCost: 15000 },
  { toCity: 'Maihar', fromWarehouse: 'Jabalpur', totalShipments: 20, totalQty: 380, totalWeight: 6500, totalCost: 12000 },
  { toCity: 'Rewa', fromWarehouse: 'Jabalpur', totalShipments: 15, totalQty: 280, totalWeight: 5200, totalCost: 9500 },
  { toCity: 'Sidhi', fromWarehouse: 'Jabalpur', totalShipments: 18, totalQty: 320, totalWeight: 6200, totalCost: 15000 },
  { toCity: 'Singrauli', fromWarehouse: 'Jabalpur', totalShipments: 12, totalQty: 220, totalWeight: 4500, totalCost: 12000 },
  { toCity: 'Shahdol', fromWarehouse: 'Jabalpur', totalShipments: 15, totalQty: 280, totalWeight: 5500, totalCost: 9800 },
  { toCity: 'Umaria', fromWarehouse: 'Jabalpur', totalShipments: 12, totalQty: 220, totalWeight: 4200, totalCost: 7500 },
  { toCity: 'Anuppur', fromWarehouse: 'Jabalpur', totalShipments: 18, totalQty: 350, totalWeight: 6800, totalCost: 12500 },
  { toCity: 'Panna', fromWarehouse: 'Jabalpur', totalShipments: 10, totalQty: 180, totalWeight: 3200, totalCost: 6800 },
  { toCity: 'Hoshangabad', fromWarehouse: 'Jabalpur', totalShipments: 12, totalQty: 220, totalWeight: 4500, totalCost: 12000 },
  { toCity: 'Bhopal', fromWarehouse: 'Jabalpur', totalShipments: 10, totalQty: 180, totalWeight: 3200, totalCost: 5500 },
  { toCity: 'Betul', fromWarehouse: 'Jabalpur', totalShipments: 8, totalQty: 150, totalWeight: 2800, totalCost: 4500 },
  { toCity: 'Amarwara', fromWarehouse: 'Jabalpur', totalShipments: 8, totalQty: 150, totalWeight: 2800, totalCost: 5200 },
  { toCity: 'Sohagpur', fromWarehouse: 'Jabalpur', totalShipments: 5, totalQty: 80, totalWeight: 1500, totalCost: 3500 },
  { toCity: 'Mauganj', fromWarehouse: 'Jabalpur', totalShipments: 5, totalQty: 80, totalWeight: 1200, totalCost: 2800 },
  { toCity: 'Baihar', fromWarehouse: 'Jabalpur', totalShipments: 5, totalQty: 80, totalWeight: 1500, totalCost: 3200 },
  { toCity: 'Gadarwara', fromWarehouse: 'Jabalpur', totalShipments: 8, totalQty: 120, totalWeight: 2500, totalCost: 4500 },

  // From Rewa
  { toCity: 'Rewa', fromWarehouse: 'Rewa', totalShipments: 85, totalQty: 1500, totalWeight: 28000, totalCost: 35000 },
  { toCity: 'Satna', fromWarehouse: 'Rewa', totalShipments: 65, totalQty: 1200, totalWeight: 22000, totalCost: 32000 },
  { toCity: 'Maihar', fromWarehouse: 'Rewa', totalShipments: 55, totalQty: 950, totalWeight: 18000, totalCost: 25000 },
  { toCity: 'Sidhi', fromWarehouse: 'Rewa', totalShipments: 80, totalQty: 1400, totalWeight: 28000, totalCost: 52000 },
  { toCity: 'Singrauli', fromWarehouse: 'Rewa', totalShipments: 15, totalQty: 280, totalWeight: 5500, totalCost: 12000 },
  { toCity: 'Shahdol', fromWarehouse: 'Rewa', totalShipments: 25, totalQty: 450, totalWeight: 8500, totalCost: 18000 },
  { toCity: 'Umaria', fromWarehouse: 'Rewa', totalShipments: 15, totalQty: 280, totalWeight: 5200, totalCost: 9500 },
  { toCity: 'Anuppur', fromWarehouse: 'Rewa', totalShipments: 20, totalQty: 380, totalWeight: 7200, totalCost: 15000 },
  { toCity: 'Mauganj', fromWarehouse: 'Rewa', totalShipments: 12, totalQty: 220, totalWeight: 4200, totalCost: 8500 },
  { toCity: 'Katni', fromWarehouse: 'Rewa', totalShipments: 20, totalQty: 380, totalWeight: 7200, totalCost: 15000 },
  { toCity: 'Murwara', fromWarehouse: 'Rewa', totalShipments: 25, totalQty: 450, totalWeight: 8500, totalCost: 18000 },
  { toCity: 'Patan', fromWarehouse: 'Rewa', totalShipments: 8, totalQty: 150, totalWeight: 2800, totalCost: 6500 },
  { toCity: 'Sihora', fromWarehouse: 'Rewa', totalShipments: 5, totalQty: 80, totalWeight: 1500, totalCost: 5200 },
  { toCity: 'Panna', fromWarehouse: 'Rewa', totalShipments: 12, totalQty: 220, totalWeight: 4200, totalCost: 8500 },
  { toCity: 'Jabalpur', fromWarehouse: 'Rewa', totalShipments: 8, totalQty: 120, totalWeight: 2200, totalCost: 5500 },
  { toCity: 'Sohagpur', fromWarehouse: 'Rewa', totalShipments: 5, totalQty: 80, totalWeight: 1500, totalCost: 4800 },
  { toCity: 'Patharia', fromWarehouse: 'Rewa', totalShipments: 3, totalQty: 50, totalWeight: 1200, totalCost: 4500 },
  { toCity: 'Ajaigarh', fromWarehouse: 'Rewa', totalShipments: 3, totalQty: 50, totalWeight: 800, totalCost: 2500 },
];

// Analytics functions
export interface WarehouseAnalytics {
  warehouseName: string;
  townCount: number;
  avgDistance: number;
  maxDistance: number;
  totalShipments: number;
  totalWeight: number;
  totalCost: number;
  towns: TownMapping[];
  percentage: number;
}

export function getWarehouseAnalytics(mappings: TownMapping[]): WarehouseAnalytics[] {
  const totalTowns = mappings.length;

  return WAREHOUSES.map((wh) => {
    const towns = mappings.filter((m) => m.nearestWarehouse.name === wh.name);
    const distances = towns.map((t) => t.distanceKm);
    const avgDist = distances.length > 0 ? distances.reduce((a, b) => a + b, 0) / distances.length : 0;
    const maxDist = distances.length > 0 ? Math.max(...distances) : 0;

    // Sum shipment data for this warehouse
    const shipments = SHIPMENT_DATA.filter((s) => s.fromWarehouse === wh.name);
    const totalShipments = shipments.reduce((a, b) => a + b.totalShipments, 0);
    const totalWeight = shipments.reduce((a, b) => a + b.totalWeight, 0);
    const totalCost = shipments.reduce((a, b) => a + b.totalCost, 0);

    return {
      warehouseName: wh.name,
      townCount: towns.length,
      avgDistance: Math.round(avgDist * 10) / 10,
      maxDistance: maxDist,
      totalShipments,
      totalWeight,
      totalCost,
      towns,
      percentage: Math.round((towns.length / totalTowns) * 100),
    };
  });
}

export function getTop20FarthestTowns(mappings: TownMapping[]): TownMapping[] {
  return [...mappings].sort((a, b) => b.distanceKm - a.distanceKm).slice(0, 20);
}

export function getOverlapZones(mappings: TownMapping[]): TownMapping[] {
  return mappings.filter((m) => m.overlapZone);
}

// Optimization: find the centroid of poorly served towns (distance > threshold)
export function suggestNewWarehouse(mappings: TownMapping[], thresholdKm: number = 200): { lat: number; lng: number; townCount: number; avgReduction: number } | null {
  const poorlyServed = mappings.filter((m) => m.distanceKm > thresholdKm);
  if (poorlyServed.length < 3) return null;

  const avgLat = poorlyServed.reduce((a, b) => a + b.town.lat, 0) / poorlyServed.length;
  const avgLng = poorlyServed.reduce((a, b) => a + b.town.lng, 0) / poorlyServed.length;

  // Calculate average reduction if new warehouse was at centroid
  const currentAvg = poorlyServed.reduce((a, b) => a + b.distanceKm, 0) / poorlyServed.length;
  const newDistances = poorlyServed.map((m) => haversineDistance(m.town.lat, m.town.lng, avgLat, avgLng));
  const newAvg = newDistances.reduce((a, b) => a + b, 0) / newDistances.length;

  return {
    lat: Math.round(avgLat * 1000) / 1000,
    lng: Math.round(avgLng * 1000) / 1000,
    townCount: poorlyServed.length,
    avgReduction: Math.round(currentAvg - newAvg),
  };
}
