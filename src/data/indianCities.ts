// Major Indian cities organized by state, with MP cities first for priority display
export const MP_CITIES = [
  'Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Dewas', 'Satna',
  'Ratlam', 'Rewa', 'Katni', 'Singrauli', 'Burhanpur', 'Khandwa', 'Bhind', 'Chhindwara',
  'Guna', 'Shivpuri', 'Vidisha', 'Chhatarpur', 'Damoh', 'Mandsaur', 'Khargone', 'Neemuch',
  'Pithampur', 'Hoshangabad', 'Itarsi', 'Sehore', 'Betul', 'Seoni', 'Datia', 'Nagda',
  'Tikamgarh', 'Shahdol', 'Morena', 'Narsinghpur', 'Dhar', 'Harda', 'Mandla', 'Barwani',
  'Jhabua', 'Alirajpur', 'Anuppur', 'Ashoknagar', 'Balaghat', 'Panna', 'Rajgarh', 'Shajapur',
  'Umaria', 'Dindori', 'Agar Malwa', 'Mauganj', 'Maihar', 'Niwari', 'Pandhurna',
  'Multai', 'Sendhwa', 'Mhow', 'Manasa', 'Gadarwara', 'Pipariya', 'Shujalpur',
  'Dabra', 'Lashkar', 'Mahidpur', 'Jaora', 'Waidhan', 'Nowgong', 'Khurai',
  'Raisen', 'Begamganj', 'Rehli',
] as const;

export const OTHER_INDIAN_CITIES = [
  'Hyderabad', 'Vishakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Warangal',
  'Tirupati', 'Rajahmundry', 'Kakinada', 'Karimnagar', 'Nizamabad', 'Khammam', 'Anantapur',
  'Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat', 'Tezpur',
  'Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 'Ara',
  'Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon', 'Jagdalpur', 'Ambikapur',
  'Delhi', 'New Delhi', 'Noida', 'Gurgaon', 'Faridabad', 'Ghaziabad', 'Greater Noida',
  'Panaji', 'Margao', 'Vasco Da Gama',
  'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Junagadh',
  'Gandhinagar', 'Anand', 'Bharuch', 'Navsari', 'Valsad', 'Morbi', 'Mehsana', 'Bhuj',
  'Chandigarh', 'Ambala', 'Karnal', 'Panipat', 'Hisar', 'Rohtak', 'Sonipat', 'Yamunanagar',
  'Shimla', 'Manali', 'Dharamshala', 'Kullu', 'Mandi', 'Solan',
  'Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Deoghar',
  'Bengaluru', 'Mysuru', 'Hubli', 'Mangaluru', 'Belgaum', 'Gulbarga', 'Davangere', 'Shimoga',
  'Bellary', 'Tumkur', 'Udupi', 'Hassan',
  'Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 'Palakkad', 'Alappuzha', 'Kottayam',
  'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Thane',
  'Navi Mumbai', 'Amravati', 'Akola', 'Latur', 'Nanded', 'Jalgaon', 'Sangli', 'Satara',
  'Dhule', 'Ahmednagar', 'Chandrapur', 'Wardha', 'Yavatmal', 'Gondia',
  'Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Berhampur', 'Puri',
  'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Pathankot',
  'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Bhilwara', 'Alwar',
  'Sikar', 'Pali', 'Bharatpur', 'Sri Ganganagar', 'Chittorgarh', 'Tonk',
  'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Erode',
  'Vellore', 'Thoothukudi', 'Dindigul', 'Thanjavur', 'Tiruppur',
  'Lucknow', 'Kanpur', 'Agra', 'Varanasi', 'Prayagraj', 'Meerut', 'Aligarh', 'Bareilly',
  'Moradabad', 'Gorakhpur', 'Jhansi', 'Mathura', 'Firozabad', 'Saharanpur', 'Muzaffarnagar',
  'Shahjahanpur', 'Rampur', 'Ayodhya', 'Sultanpur', 'Orai',
  'Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Roorkee', 'Rudrapur', 'Kashipur',
  'Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Bardhaman', 'Kharagpur',
  'Jammu', 'Srinagar', 'Imphal', 'Shillong', 'Aizawl', 'Kohima', 'Agartala', 'Itanagar', 'Gangtok',
  'Port Blair',
] as const;

export function getAllCities(): string[] {
  const mpSet = new Set<string>(MP_CITIES);
  const otherSorted = [...OTHER_INDIAN_CITIES].sort();
  const filteredOther = otherSorted.filter(c => !mpSet.has(c));
  return [...MP_CITIES, ...filteredOther];
}
