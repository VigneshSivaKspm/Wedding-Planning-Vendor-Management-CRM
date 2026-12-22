import { addDays, format, subDays } from 'date-fns';
import { db } from '@/database/db';
import type {
  AccommodationArrangement,
  ActivityLog,
  AppSettings,
  AssetReservation,
  AttendanceRecord,
  Branch,
  BridalServiceAppointment,
  BudgetItem,
  CateringPlan,
  Client,
  CompanyProfile,
  Consultation,
  CreativeMoodboard,
  DecorationRequirement,
  Employee,
  EntertainmentAssignment,
  Expense,
  FeedbackRecord,
  FollowUp,
  Guest,
  InvitationRecord,
  Invoice,
  Lead,
  LeadSource,
  LeadStatus,
  LeaveRequest,
  MediaDeliverable,
  NotificationItem,
  Payment,
  PaymentMilestone,
  PayrollRecord,
  ProjectStatus,
  ProjectTask,
  ProjectType,
  Quotation,
  ReferenceCounter,
  RefundRecord,
  RentalAsset,
  RSVPRecord,
  RunSheetItem,
  SeatingPlan,
  ServicePackage,
  TransportAssignment,
  Vendor,
  VendorAssignment,
  VendorBill,
  VendorQuotation,
  Venue,
  VenueReservation,
  WeddingEvent,
  WeddingProject,
  WeddingProposal,
} from '@/types/models';

const TODAY = new Date();
const isoDate = (offsetDays: number) => format(addDays(TODAY, offsetDays), 'yyyy-MM-dd');
const pastIso = (daysAgo: number) => format(subDays(TODAY, daysAgo), 'yyyy-MM-dd');
const nowIso = (daysAgo = 0) => subDays(TODAY, daysAgo).toISOString();

const WEDDING_COVERS = [
  'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=900&q=80',
];

const VENUE_IMAGES = [
  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
];

const DECOR_IMAGES = [
  'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507504031003-b417219a0fde?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=800&q=80',
];

function deterministic<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

export async function ensureSeeded(): Promise<void> {
  const branchCount = await db.branches.count();
  if (branchCount > 0) return;
  await seedDatabase();
}

export async function resetAndSeedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const tbl of db.tables) {
      await tbl.clear();
    }
  });
  await seedDatabase();
}

export async function seedDatabase(): Promise<void> {
  const year = TODAY.getFullYear();

  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'Erode — Head Studio',
      city: 'Erode',
      state: 'Tamil Nadu',
      location: 'Perundurai Road, Erode (Demo Address)',
      isActive: true,
      createdAt: nowIso(360),
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Coimbatore — Luxury Atelier',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      location: 'Race Course Road, Coimbatore (Demo Address)',
      isActive: true,
      createdAt: nowIso(300),
    },
    {
      id: 'br-chn',
      code: 'CHN',
      name: 'Chennai — Coastal Studio',
      city: 'Chennai',
      state: 'Tamil Nadu',
      location: 'Adyar, Chennai (Demo Address)',
      isActive: true,
      createdAt: nowIso(240),
    },
  ];

  const companyProfile: CompanyProfile = {
    id: 'company-main',
    name: 'LEO Weddings & Celebrations — Demo',
    displayName: 'LEO Weddings & Celebrations',
    addressPlaceholder: '101 Heritage Avenue, Perundurai Road, Erode (Fictional Demo Office)',
    city: 'Erode',
    state: 'Tamil Nadu',
    contactMasked: '+91 98XXX XXX10',
    email: 'studio@leoweddings.example.com',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd/MM/yyyy',
    defaultTaxRate: 18,
    updatedAt: nowIso(2),
  };

  const appSettings: AppSettings = {
    id: 'settings-main',
    companyName: 'LEO Weddings & Celebrations — Demo',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd/MM/yyyy',
    defaultTaxRate: 18,
    milestoneSplit: [20, 25, 25, 20, 10],
    compactTables: false,
  };

  const employeeSpecs = [
    ['Ananya Sundaram', 'Lead Wedding Planner', 'Planning', 'br-erode', 85000, 15000],
    ['Rohan Krishnan', 'Creative Director', 'Design & Decor', 'br-erode', 95000, 18000],
    ['Meenakshi Iyer', 'Event Operations Manager', 'Operations', 'br-erode', 80000, 12000],
    ['Siddharth Menon', 'Vendor Coordinator', 'Vendors', 'br-cbe', 62000, 9000],
    ['Kavitha Natarajan', 'Guest Relations Executive', 'Hospitality', 'br-erode', 52000, 7500],
    ['Deepak Venkatesh', 'Senior Accountant', 'Finance', 'br-erode', 70000, 10000],
    ['Priyadharshini S', 'Branch Manager', 'Management', 'br-cbe', 105000, 20000],
    ['Aravindhan K', 'Branch Manager', 'Management', 'br-chn', 110000, 22000],
    ['Nithya Rajagopal', 'Lead Wedding Planner', 'Planning', 'br-cbe', 82000, 14000],
    ['Harishankar M', 'Lead Wedding Planner', 'Planning', 'br-chn', 88000, 15000],
    ['Divyasri P', 'Decoration Coordinator', 'Design & Decor', 'br-cbe', 54000, 8000],
    ['Surya Prakash', 'Assistant Wedding Planner', 'Planning', 'br-erode', 42000, 6000],
    ['Lakshmi Narayanan', 'Client Relationship Executive', 'Sales', 'br-erode', 50000, 8500],
    ['Vishal Subramanian', 'Event Coordinator', 'Operations', 'br-chn', 48000, 7000],
    ['Swathi Balaji', 'HR Manager', 'Human Resources', 'br-erode', 72000, 11000],
    ['Ganesh Murugan', 'Vendor Coordinator', 'Vendors', 'br-chn', 60000, 8500],
    ['Revathi Chandran', 'Creative Designer', 'Design & Decor', 'br-chn', 66000, 10000],
    ['Manoj Kumar', 'Event Operations Supervisor', 'Operations', 'br-cbe', 58000, 9000],
  ] as const;

  const employees: Employee[] = employeeSpecs.map(([name, role, dept, branchId, basic, allow], i) => ({
    id: `emp-${i + 1}`,
    reference: `EMP-${String(i + 1).padStart(5, '0')}`,
    branchId,
    name,
    role,
    department: dept,
    joiningDate: pastIso(180 + i * 40),
    employmentType: i % 7 === 6 ? 'Contract' : 'Full-Time',
    contactMasked: `+91 97XXX XX${String(10 + i).padStart(2, '0')}`,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@leoweddings.example.com`,
    basicSalary: basic,
    allowances: allow,
    isActive: true,
  }));

  const servicePackages: ServicePackage[] = [
    {
      id: 'pkg-1',
      code: 'PKG-001',
      name: 'Essential Wedding Coordination',
      category: 'Event-Day Coordination',
      description: 'Focused day-of timeline, vendor call sheets, and coordination for intimate celebrations.',
      price: 75000,
      inclusions: ['Run sheet preparation', 'Vendor confirmation calls', '2 Event coordinators'],
      exclusions: ['Full creative design', 'Third-party vendor fees'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
    {
      id: 'pkg-2',
      code: 'PKG-002',
      name: 'Complete Wedding Planning',
      category: 'Full Wedding Planning',
      description: 'End-to-end planning, budgeting, vendor shortlisting, guest coordination, and execution.',
      price: 250000,
      inclusions: ['Budget management', 'Vendor curation', 'Guest RSVP & seating', 'Full event team'],
      exclusions: ['Venue & catering direct costs'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
    {
      id: 'pkg-3',
      code: 'PKG-003',
      name: 'Premium Wedding Design & Planning',
      category: 'Creative Design',
      description: 'Bespoke moodboards, floral & stage design direction, plus full wedding production.',
      price: 500000,
      inclusions: ['Custom moodboard revisions', 'Stage & decor direction', 'Dedicated lead planner'],
      exclusions: ['Custom floral materials & structures'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
    {
      id: 'pkg-4',
      code: 'PKG-004',
      name: 'Luxury Multi-day Wedding Management',
      category: 'Full Wedding Planning',
      description: 'White-glove management for 3+ day celebrations with hospitality and concierge logistics.',
      price: 1000000,
      inclusions: ['Multi-event run sheets', 'Hotel rooming lists', 'Airport transfer desk', 'Senior production crew'],
      exclusions: ['Third-party hotel & transport charges'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
    {
      id: 'pkg-5',
      code: 'PKG-005',
      name: 'Destination Wedding Coordination',
      category: 'Destination Wedding Planning',
      description: 'Resort coordination, guest travel itineraries, welcome hampers, and outdoor setups.',
      price: 750000,
      inclusions: ['Venue scouting summary', 'Guest hospitality desk', 'Multi-day production schedule'],
      exclusions: ['Guest flight & stay costs'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
    {
      id: 'pkg-6',
      code: 'PKG-006',
      name: 'Reception Planning Package',
      category: 'Partial Wedding Planning',
      description: 'Curated planning for an evening reception, stage styling, sound & entertainment.',
      price: 150000,
      inclusions: ['Reception floor plan', 'Entertainment cue sheet', 'Catering count coordination'],
      exclusions: ['Artist & banquet direct costs'],
      pricingBasis: 'Flat Package',
      isActive: true,
    },
  ];

  const venueSpecs = [
    ['Grand Lotus Convention Centre', 'Erode', 'Convention Centre', 1200, 320000, 'br-erode'],
    ['Saffron Courtyard Resort', 'Erode', 'Resort', 500, 240000, 'br-erode'],
    ['Bharathi Heritage Mandapam', 'Erode', 'Marriage Hall', 900, 180000, 'br-erode'],
    ['Emerald Lawns & Pavilion', 'Erode', 'Outdoor Garden', 650, 210000, 'br-erode'],
    ['Kongu Royal Banquet Hall', 'Erode', 'Banquet Hall', 450, 145000, 'br-erode'],
    ['Nilgiri Crest Ballroom', 'Coimbatore', 'Hotel Ballroom', 700, 380000, 'br-cbe'],
    ['Codissia Trade Heritage Hall', 'Coimbatore', 'Convention Centre', 1500, 450000, 'br-cbe'],
    ['Marigold Valley Estate', 'Coimbatore', 'Private Estate', 400, 290000, 'br-cbe'],
    ['Pearl Gardens Retreat', 'Coimbatore', 'Outdoor Garden', 550, 230000, 'br-cbe'],
    ['Kovai Classic Mandapam', 'Coimbatore', 'Marriage Hall', 800, 175000, 'br-cbe'],
    ['Coromandel Grand Resort', 'Chennai', 'Destination Wedding Venue', 950, 580000, 'br-chn'],
    ['Bayview Heritage Ballroom', 'Chennai', 'Hotel Ballroom', 650, 460000, 'br-chn'],
    ['Silk Pavilion Temple Hall', 'Chennai', 'Temple-associated Hall', 500, 195000, 'br-chn'],
    ['Palmyra Beachside Lawn', 'Chennai', 'Outdoor Garden', 600, 410000, 'br-chn'],
    ['Madras Residency Banquet', 'Chennai', 'Banquet Hall', 380, 185000, 'br-chn'],
    ['Velvet Orchid Estate', 'Coimbatore', 'Private Estate', 320, 260000, 'br-cbe'],
  ] as const;

  const venues: Venue[] = venueSpecs.map(([name, city, category, capacity, rate, branchId], i) => ({
    id: `ven-${i + 1}`,
    reference: `VEN-${String(i + 1).padStart(5, '0')}`,
    branchId,
    name,
    city,
    locationPlaceholder: `${city} Central Zone — Fictional Demo Location`,
    category,
    capacity,
    hallConfig: i % 2 === 0 ? 'Main Grand Hall + Dining Annex + Bridal Suite' : 'Open Lawn + Covered Stage Pavilion',
    amenities: ['Central AC / Ventilation', 'Bridal Changing Rooms', 'Valet Parking Area', 'Backup Generator', 'Catering Prep Kitchen'],
    parkingDescription: `Parking area for approx. ${Math.round(capacity / 4)} vehicles (demo estimate).`,
    rentalRate: rate,
    contactMasked: `+91 94XXX XX${String(20 + i).padStart(2, '0')}`,
    email: `events@${name.toLowerCase().replace(/[^a-z]+/g, '')}.example.com`,
    image: deterministic(VENUE_IMAGES, i),
    status: 'Active',
    notes: 'Demo venue record — capacities and rates are illustrative placeholders.',
  }));

  const vendorSpecs = [
    ['Aaradhana Floral & Decor', 'Wedding Decorators', 'Luxury Mandap & Floral Arches', 180000, 650000, 'br-erode'],
    ['Velvet Petal Florists', 'Florists', 'Fresh Jasmine & Rose Installations', 65000, 240000, 'br-erode'],
    ['Kaveri Royal Catering', 'Caterers', 'Traditional Banana-Leaf & Live Counters', 350000, 1400000, 'br-erode'],
    ['Annapoorna Heritage Kitchens', 'Caterers', 'South Indian & Multi-Cuisine Banquets', 300000, 1200000, 'br-cbe'],
    ['Chennai Feast Collective', 'Caterers', 'Destination Buffet & Grazing Tables', 450000, 1800000, 'br-chn'],
    ['Lumiere Lens Studios', 'Photographers', 'Candid & Editorial Wedding Stories', 120000, 420000, 'br-erode'],
    ['Prism Motion Cinema', 'Videographers', '4K Wedding Films & Drone Highlights', 110000, 380000, 'br-cbe'],
    ['Atelier Radiance Artistry', 'Makeup Artists', 'Bridal & Family HD Styling', 45000, 160000, 'br-erode'],
    ['Tress & Tiara Hair Studio', 'Hairstylists', 'Traditional & Contemporary Bridal Hair', 25000, 85000, 'br-cbe'],
    ['Rhythm Wave Sound & DJ', 'DJs', 'Sangeet Consoles & Club Acoustics', 55000, 185000, 'br-chn'],
    ['Amber Glow Lighting', 'Lighting Providers', 'Architectural Uplights & Fairylights', 75000, 260000, 'br-erode'],
    ['Echo Stage Productions', 'Stage Setup Providers', 'Modular Stages & LED Backdrops', 140000, 490000, 'br-cbe'],
    ['Nadhaswaram & Fusion Ensemble', 'Live Music Performers', 'Traditional Morning & Evening Jazz', 40000, 150000, 'br-erode'],
    ['Sugar Blossom Cakes', 'Wedding Cake Suppliers', 'Tiered Fondant & Dessert Bars', 30000, 110000, 'br-chn'],
    ['Ivory Press Invitations', 'Invitation Printers', 'Foil-Stamped Suites & Signage', 35000, 140000, 'br-erode'],
    ['Grandiose Rental Co.', 'Furniture Rental Providers', 'Chiavari Chairs & Lounge Sofas', 80000, 310000, 'br-cbe'],
    ['Horizon Travel Coaches', 'Guest Transportation Providers', 'Tempo Travellers & Luxury Sedans', 45000, 220000, 'br-erode'],
    ['Silk Loom Couture', 'Wedding Costume Providers', 'Bespoke Bridal & Groom Trousseau', 150000, 550000, 'br-chn'],
    ['Heritage Gifts & Hampers', 'Wedding Gift Suppliers', 'Curated Return Gift Boxes', 60000, 280000, 'br-erode'],
    ['Crest Event Staffing', 'Event Staffing Agencies', 'Hospitality Ushers & Production Crew', 40000, 160000, 'br-cbe'],
    ['Starlight Acoustic Trio', 'Entertainment Artists', 'Reception Strings & Acoustic Sets', 65000, 195000, 'br-chn'],
    ['Royal Canopy Decor', 'Wedding Decorators', 'Outdoor Pavilion Draping & Props', 210000, 720000, 'br-chn'],
  ] as const;

  const vendors: Vendor[] = vendorSpecs.map(([name, category, spec, minP, maxP, branchId], i) => ({
    id: `vnd-${i + 1}`,
    reference: `VND-${String(i + 1).padStart(5, '0')}`,
    branchId,
    name,
    category,
    specialization: spec,
    supportedLocations: ['Erode', 'Coimbatore', 'Chennai'],
    contactPerson: ['Senthil K', 'Meera V', 'Prakash R', 'Bala N', 'Shalini D'][i % 5],
    contactMasked: `+91 96XXX XX${String(30 + i).padStart(2, '0')}`,
    email: `booking@${name.toLowerCase().replace(/[^a-z]+/g, '')}.example.com`,
    priceRangeMin: minP,
    priceRangeMax: maxP,
    paymentTerms: i % 2 === 0 ? '30% Advance, 50% Pre-Event, 20% On Completion' : '25% Advance, 75% Before Setup',
    rating: Number((4.1 + (i % 9) * 0.1).toFixed(1)),
    portfolioImage: deterministic(DECOR_IMAGES, i),
    isActive: true,
    notes: 'Fictional demonstration supplier record.',
  }));

  const flagshipCouples: [string, string, string, ProjectType, ProjectStatus, number, number, number, number, string, string][] = [
    ['Arjun & Meera', 'Elegant Garden Wedding', 'arjun.meera@example.com', 'Outdoor Wedding', 'Planning', 28, 450, 2800000, 350000, 'br-erode', 'ven-4'],
    ['Karthik & Nandhini', 'Traditional Tamil Wedding', 'karthik.nandhini@example.com', 'Traditional Wedding', 'Vendor Coordination', 42, 850, 4200000, 450000, 'br-erode', 'ven-1'],
    ['Aditya & Priya', 'Luxury Resort Celebration', 'aditya.priya@example.com', 'Luxury Wedding', 'Design Development', 65, 600, 6800000, 850000, 'br-chn', 'ven-11'],
    ['Vikram & Ananya', 'Contemporary Reception', 'vikram.ananya@example.com', 'Reception-only Event', 'Execution Preparation', 14, 400, 1800000, 220000, 'br-cbe', 'ven-6'],
    ['Rahul & Divya', 'Destination Wedding', 'rahul.divya@example.com', 'Destination Wedding', 'Confirmed', 92, 320, 5500000, 750000, 'br-chn', 'ven-14'],
    ['Sanjay & Kavya', 'Intimate Family Wedding', 'sanjay.kavya@example.com', 'Intimate Wedding', 'In Progress', 4, 180, 1250000, 180000, 'br-cbe', 'ven-8'],
    ['Pranav & Shreya', 'Multi-day Heritage Wedding', 'pranav.shreya@example.com', 'Multi-day Wedding', 'Completed', -18, 700, 4900000, 600000, 'br-erode', 'ven-3'],
    ['Rishi & Harshini', 'Evening Ballroom Gala', 'rishi.harshini@example.com', 'Reception-only Event', 'Completed', -35, 350, 2100000, 280000, 'br-cbe', 'ven-9'],
    ['Tarun & Ishwarya', 'Coastal Twilight Wedding', 'tarun.ishwarya@example.com', 'Destination Wedding', 'Financial Closure Pending', -10, 420, 3900000, 500000, 'br-chn', 'ven-12'],
    ['Gautam & Keerthana', 'Botanical Courtyard Wedding', 'gautam.keerthana@example.com', 'Outdoor Wedding', 'Planning', 54, 300, 2400000, 300000, 'br-erode', 'ven-2'],
    ['Nikhil & Varsha', 'Royal Grand Ballroom', 'nikhil.varsha@example.com', 'Luxury Wedding', 'Vendor Coordination', 78, 650, 6100000, 780000, 'br-cbe', 'ven-7'],
    ['Ashwin & Madhuri', 'Classic Muhurtham & Feast', 'ashwin.madhuri@example.com', 'Traditional Wedding', 'Closed', -62, 550, 3100000, 380000, 'br-erode', 'ven-5'],
  ];

  const clients: Client[] = flagshipCouples.map(([couple, , email, , , offset, , , , branchId], i) => ({
    id: `clt-${i + 1}`,
    reference: `CLT-${String(i + 1).padStart(6, '0')}`,
    branchId,
    primaryName: `${couple.split(' & ')[0]} Family`,
    coupleNames: couple,
    contactMasked: `+91 98XXX XX${String(40 + i).padStart(2, '0')}`,
    email,
    city: branchId === 'br-erode' ? 'Erode' : branchId === 'br-cbe' ? 'Coimbatore' : 'Chennai',
    preferredLanguage: i % 3 === 0 ? 'Tamil & English' : 'English',
    assignedPlannerId: i % 3 === 0 ? 'emp-1' : i % 3 === 1 ? 'emp-9' : 'emp-10',
    preferredCommMethod: 'Phone / Video — Demo',
    weddingDate: isoDate(offset),
    leadId: `lead-${i + 1}`,
    notes: 'Fictional client profile created for demonstration.',
    isArchived: false,
    createdAt: nowIso(120 - i * 4),
    updatedAt: nowIso(5),
  }));

  const projects: WeddingProject[] = flagshipCouples.map(
    ([couple, subtitle, , type, status, offset, guests, budget, fee, branchId, venueId], i) => ({
      id: `prj-${i + 1}`,
      reference: `WED-${year}-${String(i + 1).padStart(5, '0')}`,
      branchId,
      title: `${couple} — ${subtitle}`,
      clientId: `clt-${i + 1}`,
      coupleNames: couple,
      weddingDate: isoDate(offset),
      location: branchId === 'br-erode' ? 'Erode, Tamil Nadu' : branchId === 'br-cbe' ? 'Coimbatore, Tamil Nadu' : 'Chennai, Tamil Nadu',
      venueId,
      projectType: type,
      expectedGuestCount: guests,
      approvedBudget: budget,
      planningFee: fee,
      billingStructure: i % 2 === 0 ? 'Planning Fee Only' : 'Inclusive Package',
      leadPlannerId: i % 3 === 0 ? 'emp-1' : i % 3 === 1 ? 'emp-9' : 'emp-10',
      creativeDirectorId: 'emp-2',
      operationsManagerId: 'emp-3',
      coverImage: deterministic(WEDDING_COVERS, i),
      startDate: pastIso(90 - (i % 5) * 10),
      plannedEndDate: isoDate(offset + 7),
      status,
      proposalId: `prop-${i + 1}`,
      notes: 'Fictional demonstration wedding project.',
      isArchived: false,
      createdAt: nowIso(100 - i * 3),
      updatedAt: nowIso(2),
    }),
  );

  // Leads (36 realistic leads across pipeline statuses)
  const leadStatuses: LeadStatus[] = [
    'New', 'Contacted', 'Consultation Scheduled', 'Qualified', 'Requirements Collected',
    'Proposal Preparing', 'Proposal Shared — Demo', 'Negotiation', 'Confirmed', 'Lost',
  ];
  const leadSources: LeadSource[] = [
    'Walk-in', 'Client Referral', 'Social Media — Demo', 'Website Enquiry — Demo',
    'Phone Enquiry — Demo', 'WhatsApp Enquiry — Demo', 'Venue Referral', 'Vendor Referral',
  ];
  const extraCouples = [
    'Surya & Rekha', 'Varun & Nisha', 'Raghav & Pooja', 'Kiran & Sneha',
    'Abhishek & Sowmya', 'Balaji & Vidya', 'Naveen & Janani', 'Harish & Ramya',
    'Akash & Deepthi', 'Dinesh & Bhavani', 'Sathish & Gayathri', 'Vinoth & Aarthi',
    'Rajesh & Subha', 'Mohan & Preethi', 'Kishore & Aparna', 'Srinivas & Lavanya',
    'Deepan & Shalini', 'Pradeep & Pavithra', 'Vignesh & Monika', 'Sandeep & Kritika',
    'Gokul & Nanditha', 'Mahesh & Swetha', 'Jayesh & Pallavi', 'Vivek & Soundarya',
  ];
  const leads: Lead[] = [];
  for (let i = 0; i < 36; i++) {
    const isFlagship = i < flagshipCouples.length;
    const couple = isFlagship ? flagshipCouples[i][0] : extraCouples[i - flagshipCouples.length];
    const branchId = isFlagship ? flagshipCouples[i][9] : deterministic(['br-erode', 'br-cbe', 'br-chn'], i);
    const status: LeadStatus = isFlagship ? 'Confirmed' : deterministic(leadStatuses, i);
    const budget = isFlagship ? flagshipCouples[i][7] : 1200000 + (i % 8) * 550000;
    leads.push({
      id: `lead-${i + 1}`,
      reference: `LEAD-${String(i + 1).padStart(6, '0')}`,
      branchId,
      clientName: `${couple.split(' & ')[0]} Family`,
      coupleNames: couple,
      contactMasked: `+91 95XXX XX${String(10 + (i % 89)).padStart(2, '0')}`,
      email: `${couple.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      homeCity: branchId === 'br-erode' ? 'Erode' : branchId === 'br-cbe' ? 'Coimbatore' : 'Chennai',
      weddingLocation: branchId === 'br-erode' ? 'Erode' : branchId === 'br-cbe' ? 'Coimbatore' : 'Chennai',
      weddingDate: isFlagship ? isoDate(flagshipCouples[i][5]) : isoDate(30 + i * 7),
      flexibleDate: i % 4 === 0,
      weddingCategory: deterministic(['Traditional Wedding', 'Luxury Wedding', 'Destination Wedding', 'Outdoor Wedding', 'Reception-only Event'], i),
      estimatedGuestCount: isFlagship ? flagshipCouples[i][6] : 200 + (i % 7) * 100,
      budgetMin: Math.round(budget * 0.85),
      budgetMax: Math.round(budget * 1.15),
      estimatedBudget: budget,
      requiredServices: ['Full Planning', 'Decoration', 'Catering', 'Photography'],
      leadSource: deterministic(leadSources, i),
      assignedPlannerId: deterministic(['emp-1', 'emp-9', 'emp-10', 'emp-13'], i),
      priority: deterministic(['Low', 'Medium', 'High', 'Urgent'] as const, i),
      followUpDate: isoDate((i % 10) - 2),
      status,
      lostReason: status === 'Lost' ? 'Date unavailable / budget mismatch (demo)' : undefined,
      convertedClientId: isFlagship ? `clt-${i + 1}` : undefined,
      stageHistory: [
        { status: 'New', date: pastIso(25 + (i % 15)), note: 'Initial demo enquiry recorded.' },
        ...(status !== 'New' ? [{ status, date: pastIso(3), note: 'Stage updated.' }] : []),
      ],
      notes: 'Fictional demonstration lead enquiry.',
      isArchived: false,
      createdAt: nowIso(30 + i),
      updatedAt: nowIso(i % 5),
    });
  }

  // Consultations
  const consultations: Consultation[] = leads.slice(0, 14).map((l, i) => ({
    id: `con-${i + 1}`,
    reference: `CON-${year}-${String(i + 1).padStart(5, '0')}`,
    branchId: l.branchId,
    leadId: l.id,
    clientId: l.convertedClientId,
    coupleNames: l.coupleNames,
    assignedPlannerId: l.assignedPlannerId,
    scheduledDate: isoDate((i % 9) - 3),
    meetingTime: ['10:30', '14:00', '16:30', '11:00'][i % 4],
    meetingType: deterministic(['In-Person', 'Video Call — Demo', 'Phone Call — Demo', 'Site Visit'] as const, i),
    notes: 'Discussed venue shortlist, event count, and preliminary budget range.',
    followUpDate: isoDate((i % 7) + 2),
    status: i < 8 ? 'Completed' : 'Scheduled',
    requirements: {
      weddingLocation: l.weddingLocation,
      dateRangeStart: l.weddingDate,
      dateRangeEnd: l.weddingDate,
      expectedGuestCount: l.estimatedGuestCount,
      numberOfEvents: 3,
      venuePreference: 'Spacious hall with outdoor lawn',
      themePreference: 'Warm ivory, blush & champagne gold',
      decorationPreference: 'Fresh florals & soft architectural lighting',
      cateringPreference: 'Traditional banquet & live dessert counter',
      photographyRequirements: 'Candid + cinematic wedding film',
      entertainmentRequirements: 'Live acoustic / Sangeet DJ',
      accommodationRequired: i % 2 === 0,
      transportationRequired: i % 3 === 0,
      approximateBudget: l.estimatedBudget,
      priorityServices: ['Planning', 'Decoration', 'Catering'],
      specialPreferences: 'Manually entered family preferences (demo).',
      notes: 'No assumptions inferred.',
    },
    createdAt: nowIso(14 - i),
  }));

  // Follow-ups
  const followUps: FollowUp[] = leads.slice(0, 16).map((l, i) => ({
    id: `fu-${i + 1}`,
    branchId: l.branchId,
    leadId: l.id,
    clientId: l.convertedClientId,
    subject: `Follow up with ${l.coupleNames} on proposal & venue options`,
    assignedToId: l.assignedPlannerId,
    dueDate: isoDate((i % 8) - 2),
    priority: l.priority,
    status: i < 4 ? 'Completed' : i < 6 ? 'Overdue' : 'Pending',
    notes: 'Demo follow-up reminder.',
    createdAt: nowIso(7),
  }));

  // Proposals
  const proposals: WeddingProposal[] = projects.map((p, i) => ({
    id: `prop-${i + 1}`,
    reference: `PROP-${year}-${String(i + 1).padStart(5, '0')}`,
    branchId: p.branchId,
    leadId: `lead-${i + 1}`,
    clientId: p.clientId,
    coupleNames: p.coupleNames,
    weddingDate: p.weddingDate,
    title: `${p.coupleNames} — Bespoke Celebration Proposal`,
    concept: 'Curated ivory, dusty rose & antique gold aesthetic blending heritage elegance with effortless guest flow.',
    packageId: servicePackages[i % servicePackages.length].id,
    selectedServices: servicePackages[i % servicePackages.length].inclusions,
    proposedEvents: ['Mehendi', 'Sangeet', 'Wedding Ceremony', 'Reception'],
    venueOption: venues.find((v) => v.id === p.venueId)?.name || 'Shortlisted Heritage Venue',
    creativeTheme: 'Luxury Editorial Botanical & Heritage',
    estimatedTotalBudget: p.approvedBudget,
    planningFee: p.planningFee,
    inclusions: ['Dedicated lead planner', 'Budget tracker & revisions', 'Vendor coordination', 'Event-day run sheets'],
    exclusions: ['Third-party direct venue & catering charges unless inclusive'],
    paymentTerms: '20% Booking, 25% Planning, 25% Vendor Confirmation, 20% Pre-Wedding, 10% Final',
    validityDate: isoDate(30),
    status: i < 6 ? 'Converted to Project' : i < 9 ? 'Accepted — Demo' : 'Shared — Demo',
    version: 2,
    revisions: [
      { version: 1, date: pastIso(40), planningFee: Math.round(p.planningFee * 0.9), estimatedBudget: Math.round(p.approvedBudget * 0.95), notes: 'Initial draft shared', status: 'Draft' },
      { version: 2, date: pastIso(25), planningFee: p.planningFee, estimatedBudget: p.approvedBudget, notes: 'Added Sangeet decor direction', status: 'Converted to Project' },
    ],
    convertedProjectId: p.id,
    notes: 'Demo proposal — local acceptance is not a legal contract.',
    createdAt: nowIso(40),
    updatedAt: nowIso(20),
  }));

  // Quotations
  const quotations: Quotation[] = projects.map((p, i) => ({
    id: `quo-${i + 1}`,
    reference: `QUO-${year}-${String(i + 1).padStart(5, '0')}`,
    branchId: p.branchId,
    clientId: p.clientId,
    projectId: p.id,
    coupleNames: p.coupleNames,
    weddingDate: p.weddingDate,
    items: [
      { id: `qi-${i}-1`, description: 'Wedding Planning & Coordination Fee', quantity: 1, unitPrice: p.planningFee, estimatedDirectCost: Math.round(p.planningFee * 0.35) },
      { id: `qi-${i}-2`, description: 'Creative Moodboard & Design Direction', quantity: 1, unitPrice: 45000, estimatedDirectCost: 15000 },
    ],
    discount: i % 3 === 0 ? 15000 : 0,
    taxRate: 18,
    depositRequirement: Math.round(p.planningFee * 0.25),
    validityDate: isoDate(21),
    status: i < 7 ? 'Accepted — Demo' : i < 10 ? 'Shared — Demo' : 'Draft',
    version: 1,
    terms: 'Illustrative demo quotation. Taxes are configured demonstration rates.',
    createdAt: nowIso(35 - i),
    updatedAt: nowIso(10),
  }));

  // Events (4 per first 6 flagship, 2 per rest = 36 events)
  const events: WeddingEvent[] = [];
  let evtIdx = 1;
  projects.forEach((p, i) => {
    const templateEvents = i < 6
      ? [
          ['Mehendi', '15:00', '18:30', -1, 'Garden Courtyard'],
          ['Sangeet', '19:00', '22:30', -1, 'Grand Lawn'],
          ['Wedding Ceremony', '07:30', '11:30', 0, 'Main Hall'],
          ['Reception', '18:30', '22:00', 0, 'Ballroom'],
        ]
      : [
          ['Wedding Ceremony', '08:00', '11:30', 0, 'Main Hall'],
          ['Reception', '18:30', '22:00', 0, 'Dining Hall'],
        ];
    for (const [type, start, end, dayDelta, area] of templateEvents) {
      const eventDate = format(addDays(new Date(p.weddingDate), Number(dayDelta)), 'yyyy-MM-dd');
      events.push({
        id: `evt-${evtIdx}`,
        reference: `EVT-${year}-${String(evtIdx).padStart(5, '0')}`,
        branchId: p.branchId,
        projectId: p.id,
        title: `${p.coupleNames} — ${type}`,
        eventType: String(type),
        date: eventDate,
        startTime: String(start),
        endTime: String(end),
        venueId: p.venueId,
        hallArea: String(area),
        expectedGuestCount: Math.round(p.expectedGuestCount * (type === 'Mehendi' ? 0.5 : 1)),
        coordinatorId: deterministic(['emp-1', 'emp-3', 'emp-9', 'emp-10', 'emp-14'], evtIdx),
        theme: type === 'Mehendi' ? 'Marigold & Mint Botanical' : type === 'Sangeet' ? 'Starlight Plum & Gold' : 'Ivory Heritage Floral',
        eventBudget: Math.round(p.approvedBudget / templateEvents.length),
        requiredVendorCategories: ['Wedding Decorators', 'Caterers', 'Photographers'],
        status: p.status === 'Completed' || p.status === 'Closed' ? 'Completed' : i === 5 ? 'Ready — Administrative' : 'Confirmed',
        notes: 'Demo scheduled wedding event.',
        createdAt: p.createdAt,
      });
      evtIdx++;
    }
  });

  // Tasks & Milestones (8 per first 6, 4 per rest = 72 tasks)
  const taskTemplates = [
    ['Confirm venue floor plan & hold', 'Venue Coordination', 2, -45],
    ['Finalize moodboard & floral palette', 'Creative Design', 2, -35],
    ['Compare catering & tasting quotations', 'Vendor Coordination', 2, -30],
    ['Finalize photography & cinema team', 'Photography', 1, -25],
    ['Prepare master guest list & groups', 'Guest Management', 2, -20],
    ['Lock event-day run sheet timings', 'Event-Day Operations', 2, -7],
    ['Confirm rooming list with hotel', 'Accommodation', 1, -10],
    ['Review final vendor payables', 'Financial Closure', 1, 3],
  ] as const;
  const tasks: ProjectTask[] = [];
  let tIdx = 1;
  projects.forEach((p, pi) => {
    const count = pi < 6 ? taskTemplates.length : 4;
    for (let j = 0; j < count; j++) {
      const [title, cat, weight, dueDelta] = taskTemplates[j];
      const base = new Date(p.weddingDate);
      const due = format(addDays(base, dueDelta), 'yyyy-MM-dd');
      const start = format(addDays(base, dueDelta - 14), 'yyyy-MM-dd');
      const isDone = p.status === 'Completed' || p.status === 'Closed' || (pi < 6 && j < 3);
      tasks.push({
        id: `task-${tIdx}`,
        reference: `TASK-${year}-${String(tIdx).padStart(5, '0')}`,
        branchId: p.branchId,
        projectId: p.id,
        eventId: events.find((e) => e.projectId === p.id)?.id,
        title: `${title} (${p.coupleNames})`,
        category: cat,
        assignedEmployeeId: deterministic(['emp-1', 'emp-2', 'emp-3', 'emp-4', 'emp-5', 'emp-9', 'emp-10'], tIdx),
        startDate: start,
        dueDate: due,
        priority: j < 2 ? 'High' : j === 5 ? 'Urgent' : 'Medium',
        dependencies: j > 0 && j < 4 ? [`task-${tIdx - 1}`] : [],
        weight,
        status: isDone ? 'Completed' : j === 3 && pi % 2 === 0 ? 'In Progress' : j === 4 && pi === 1 ? 'Awaiting Review' : 'Not Started',
        isMilestone: j === 0 || j === 5 || j === 7,
        notes: 'Demo checklist task.',
        createdAt: p.createdAt,
        updatedAt: nowIso(1),
      });
      tIdx++;
    }
  });

  // Budget items
  const budgetCats = [
    ['Venue Rental', 0.16],
    ['Wedding Decoration', 0.22],
    ['Catering', 0.28],
    ['Photography', 0.08],
    ['Videography', 0.05],
    ['Entertainment', 0.05],
    ['Lighting and Sound', 0.04],
    ['Guest Accommodation', 0.06],
    ['Transportation', 0.02],
    ['Planning Fees', 0.04],
  ] as const;
  const budgetItems: BudgetItem[] = [];
  let bIdx = 1;
  projects.forEach((p, pi) => {
    budgetCats.forEach(([cat, ratio], ci) => {
      const approved = Math.round(p.approvedBudget * ratio);
      const estimated = Math.round(approved * (0.95 + (ci % 3) * 0.03));
      const isDone = p.status === 'Completed' || p.status === 'Closed';
      const committed = Math.round(approved * (isDone ? 1.01 : 0.72));
      const actual = isDone ? Math.round(approved * (ci === 1 ? 1.08 : 0.98)) : Math.round(approved * 0.35);
      const paid = isDone ? actual : Math.round(actual * 0.6);
      budgetItems.push({
        id: `bdg-${bIdx++}`,
        branchId: p.branchId,
        projectId: p.id,
        category: cat,
        description: `${cat} allocation — ${p.coupleNames}`,
        estimatedAmount: estimated,
        approvedAmount: approved,
        vendorId: vendors[(pi + ci) % vendors.length].id,
        committedCost: committed,
        actualCost: actual,
        paidAmount: paid,
        revision: 1,
        notes: 'Fictional demo budget line.',
        updatedAt: nowIso(2),
      });
    });
  });

  // Venue Reservations
  const venueReservations: VenueReservation[] = events.slice(0, 18).map((ev, i) => ({
    id: `vr-${i + 1}`,
    branchId: ev.branchId,
    projectId: ev.projectId,
    eventId: ev.id,
    venueId: ev.venueId || 'ven-1',
    hallArea: ev.hallArea,
    date: ev.date,
    startTime: ev.startTime,
    endTime: ev.endTime,
    setupStartTime: ev.startTime === '07:30' ? '05:30' : '12:00',
    dismantleEndTime: '23:30',
    agreedCost: venues.find((v) => v.id === ev.venueId)?.rentalRate || 250000,
    deposit: 75000,
    confirmationRef: `VREF-DEMO-${String(1000 + i)}`,
    status: ev.status === 'Completed' ? 'Completed' : i % 4 === 0 ? 'Tentative Hold' : 'Confirmed — Demo',
    notes: 'Demo venue reservation — includes setup/dismantle buffer.',
    createdAt: nowIso(30),
  }));

  // Vendor Quotations (for comparison)
  const vendorQuotations: VendorQuotation[] = [];
  let vqIdx = 1;
  projects.slice(0, 6).forEach((p, pi) => {
    const decorVendors = [vendors[0], vendors[1], vendors[21]];
    decorVendors.forEach((v, vi) => {
      const price = Math.round(p.approvedBudget * 0.2 * (0.9 + vi * 0.12));
      vendorQuotations.push({
        id: `vq-${vqIdx}`,
        reference: `VQ-${year}-${String(vqIdx).padStart(5, '0')}`,
        branchId: p.branchId,
        projectId: p.id,
        vendorId: v.id,
        category: v.category,
        servicePackage: `${v.specialization} — Option ${vi + 1}`,
        quantity: 1,
        unitPrice: price,
        totalQuoted: price,
        includedServices: ['Stage backdrop', 'Entrance arch', 'Table centerpieces'],
        exclusions: ['Generator backup', 'Extra floral upgrades'],
        paymentTerms: v.paymentTerms,
        availabilityStatus: vi === 2 ? 'Limited' : 'Available — Demo',
        validUntil: isoDate(15 + vi * 5),
        selected: vi === 0,
        selectionReason: vi === 0 ? 'Best aesthetic match & balanced pricing (demo)' : undefined,
        version: 1,
        notes: 'Illustrative demo supplier quote.',
        createdAt: nowIso(20 - pi),
      });
      vqIdx++;
    });
  });

  // Vendor Assignments & Work Orders
  const vendorAssignments: VendorAssignment[] = [];
  let vaIdx = 1;
  projects.forEach((p, pi) => {
    const assignedVendors = [vendors[0], vendors[2 + (pi % 3)], vendors[5], vendors[6], vendors[9]];
    assignedVendors.forEach((v, vi) => {
      const cost = Math.round(p.approvedBudget * [0.22, 0.26, 0.08, 0.05, 0.04][vi]);
      const isDone = p.status === 'Completed' || p.status === 'Closed';
      vendorAssignments.push({
        id: `va-${vaIdx}`,
        workOrderRef: `WO-${year}-${String(vaIdx).padStart(5, '0')}`,
        branchId: p.branchId,
        projectId: p.id,
        eventId: events.find((e) => e.projectId === p.id)?.id,
        vendorId: v.id,
        category: v.category,
        description: `${v.specialization} for ${p.coupleNames}`,
        date: p.weddingDate,
        startTime: vi === 4 ? '18:00' : '06:00',
        endTime: vi === 4 ? '23:00' : '22:00',
        coordinatorId: 'emp-4',
        agreedCost: cost,
        deposit: Math.round(cost * 0.25),
        deliverables: ['Design mockup', 'On-site setup', 'Final handover'],
        deliverablesCompleted: isDone ? 3 : vi % 2 === 0 ? 1 : 2,
        status: isDone ? 'Closed' : vi === 1 ? 'Confirmation Pending' : 'Confirmed — Demo',
        notes: 'Local demo work order.',
        createdAt: nowIso(28),
      });
      vaIdx++;
    });
  });

  // Moodboards
  const moodboards: CreativeMoodboard[] = projects.slice(0, 8).map((p, i) => ({
    id: `mb-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    title: `${p.coupleNames} — ${['Ivory Garden Romance', 'Heritage Temple Gold', 'Coastal Plum Twilight', 'Modern Botanical Luxe'][i % 4]}`,
    conceptNotes: 'Soft layered textiles, warm brass lanterns, abundant jasmine and garden roses.',
    palette: i % 2 === 0 ? ['#8A4961', '#C5A46D', '#F8F5F3', '#DDB6C1', '#47313E'] : ['#4E6E58', '#E4C593', '#F5EFE6', '#9C5B5B', '#2C2A29'],
    items: [
      { id: `mbi-${i}-1`, title: 'Main Stage Backdrop', category: 'Wedding Stage', imageUrl: DECOR_IMAGES[0], note: 'Layered floral arch with warm drapes.' },
      { id: `mbi-${i}-2`, title: 'Reception Table Styling', category: 'Table Decoration', imageUrl: DECOR_IMAGES[1], note: 'Gold cutlery & taper candles.' },
      { id: `mbi-${i}-3`, title: 'Entrance Floral Arch', category: 'Entrance Decoration', imageUrl: DECOR_IMAGES[2], note: 'Welcome signage & fresh blooms.' },
      { id: `mbi-${i}-4`, title: 'Ambient Lighting Mood', category: 'Lighting Inspiration', imageUrl: DECOR_IMAGES[3], note: 'Warm fairy lights overhead.' },
    ],
    version: 2,
    revisions: [
      { version: 1, date: pastIso(22), status: 'Concept Draft', note: 'Initial palette exploration' },
      { version: 2, date: pastIso(10), status: i < 4 ? 'Approved — Demo' : 'Client Review — Demo', note: 'Refined floral accent tones' },
    ],
    status: i < 4 ? 'Approved — Demo' : i < 6 ? 'Client Review — Demo' : 'Internal Review',
    updatedAt: nowIso(3),
  }));

  // Decorations
  const decorations: DecorationRequirement[] = projects.slice(0, 6).flatMap((p, pi) => {
    const ev = events.find((e) => e.projectId === p.id);
    return [
      {
        id: `dec-${pi}-1`,
        branchId: p.branchId,
        projectId: p.id,
        eventId: ev?.id || 'evt-1',
        venueArea: 'Main Entrance',
        category: 'Entrance Arch',
        description: 'Fresh jasmine & dusty rose curved arch with welcome board',
        quantity: 1,
        vendorId: 'vnd-1',
        estimatedCost: 85000,
        actualCost: pi === 5 ? 88000 : 0,
        setupStart: '05:00',
        setupEnd: '07:00',
        coordinatorId: 'emp-11',
        status: pi === 5 ? 'Completed' : pi < 3 ? 'Assigned' : 'Planned',
        notes: 'Demo decorative requirement.',
      },
      {
        id: `dec-${pi}-2`,
        branchId: p.branchId,
        projectId: p.id,
        eventId: ev?.id || 'evt-1',
        venueArea: 'Center Hall',
        category: 'Wedding Stage',
        description: 'Custom champagne draped stage with floral clusters & seating',
        quantity: 1,
        vendorId: 'vnd-1',
        estimatedCost: 260000,
        actualCost: pi === 5 ? 255000 : 0,
        setupStart: '04:00',
        setupEnd: '07:00',
        coordinatorId: 'emp-2',
        status: pi === 5 ? 'Setup Recorded' : 'Assigned',
        notes: 'Demo decorative requirement — not a structural safety certification.',
      },
    ];
  });

  // Guests & RSVP Records (30 guests per first 6 flagship = 180 rich guests)
  const firstNames = ['Aarav', 'Diya', 'Kabir', 'Anika', 'Rohan', 'Isha', 'Vivaan', 'Saanvi', 'Aditya', 'Myra', 'Reyansh', 'Aanya', 'Sai', 'Kiara', 'Arnav', 'Pari', 'Dhruv', 'Navya', 'Ishaan', 'Riya'];
  const lastNames = ['Nair', 'Iyer', 'Subramanian', 'Reddy', 'Menon', 'Krishnan', 'Rao', 'Sharma', 'Pillai', 'Sundaram'];
  const guestGroups = ['Partner A Family', 'Partner B Family', 'Relatives', 'Friends', 'Colleagues', 'VIP Guest Category'];
  const rsvpStatuses = ['Attending — Demo', 'Attending — Demo', 'Attending — Demo', 'Awaiting Response', 'Invited — Demo', 'Declined — Demo', 'Tentative'] as const;

  const guests: Guest[] = [];
  const rsvpRecords: RSVPRecord[] = [];
  let gIdx = 1;
  projects.slice(0, 6).forEach((p, pi) => {
    const pEvents = events.filter((e) => e.projectId === p.id);
    for (let gi = 0; gi < 28; gi++) {
      const name = `${firstNames[(pi * 5 + gi) % firstNames.length]} ${lastNames[(gi + pi) % lastNames.length]}`;
      const status = rsvpStatuses[(gi + pi) % rsvpStatuses.length];
      const accomp = gi % 3 === 0 ? 2 : gi % 2 === 0 ? 1 : 0;
      const gId = `gst-${gIdx}`;
      guests.push({
        id: gId,
        reference: `GST-${String(gIdx).padStart(6, '0')}`,
        branchId: p.branchId,
        projectId: p.id,
        name,
        group: guestGroups[gi % guestGroups.length],
        familyGroup: `${lastNames[(gi + pi) % lastNames.length]} Household`,
        relationship: gi % 4 === 0 ? 'Close Family' : 'Guest',
        contactMasked: `+91 90XXX XX${String(10 + (gi % 89)).padStart(2, '0')}`,
        accompanyingCount: accomp,
        invitedEventIds: pEvents.map((e) => e.id),
        rsvpStatus: status,
        mealPreference: gi % 5 === 0 ? 'Jain / Pure Veg (manual)' : gi % 3 === 0 ? 'Non-Vegetarian (manual)' : 'Vegetarian (manual)',
        accommodationNeeded: gi % 4 === 0,
        transportNeeded: gi % 5 === 0,
        notes: 'Fictional demo guest.',
      });
      pEvents.forEach((ev) => {
        rsvpRecords.push({
          id: `rsvp-${gId}-${ev.id}`,
          projectId: p.id,
          eventId: ev.id,
          guestId: gId,
          status,
          attendeeCount: status === 'Attending — Demo' ? 1 + accomp : 0,
          updatedAt: nowIso(gi % 7),
        });
      });
      gIdx++;
    }
  });

  // Seating Plans
  const seatingPlans: SeatingPlan[] = projects.slice(0, 4).map((p, pi) => {
    const ev = events.find((e) => e.projectId === p.id && e.eventType === 'Reception') || events.find((e) => e.projectId === p.id)!;
    const pGuests = guests.filter((g) => g.projectId === p.id);
    const plan: SeatingPlan = {
      id: `seat-${pi + 1}`,
      branchId: p.branchId,
      projectId: p.id,
      eventId: ev.id,
      name: `${p.coupleNames} — ${ev.eventType} Layout`,
      elements: [
        { id: `el-${pi}-stage`, label: 'Main Stage', type: 'stage', x: 260, y: 24, width: 320, height: 76, rotation: 0, capacity: 0, assignedGuestIds: [] },
        { id: `el-${pi}-dance`, label: 'Dance Floor', type: 'dance-floor', x: 310, y: 120, width: 220, height: 110, rotation: 0, capacity: 0, assignedGuestIds: [] },
        { id: `el-${pi}-t1`, label: 'Table 1 — VIP', type: 'round-table', x: 80, y: 140, width: 100, height: 100, rotation: 0, capacity: 8, guestGroup: 'VIP Guest Category', assignedGuestIds: pGuests.slice(0, 5).map((g) => g.id) },
        { id: `el-${pi}-t2`, label: 'Table 2 — Partner A', type: 'round-table', x: 80, y: 280, width: 100, height: 100, rotation: 0, capacity: 8, guestGroup: 'Partner A Family', assignedGuestIds: pGuests.slice(5, 11).map((g) => g.id) },
        { id: `el-${pi}-t3`, label: 'Table 3 — Partner B', type: 'round-table', x: 640, y: 140, width: 100, height: 100, rotation: 0, capacity: 8, guestGroup: 'Partner B Family', assignedGuestIds: pGuests.slice(11, 16).map((g) => g.id) },
        { id: `el-${pi}-t4`, label: 'Table 4 — Friends', type: 'rect-table', x: 610, y: 290, width: 140, height: 80, rotation: 0, capacity: 10, guestGroup: 'Friends', assignedGuestIds: [] },
        { id: `el-${pi}-buffet`, label: 'Buffet Area', type: 'buffet', x: 250, y: 390, width: 340, height: 64, rotation: 0, capacity: 0, assignedGuestIds: [] },
        { id: `el-${pi}-ent`, label: 'Main Entrance', type: 'entrance', x: 350, y: 470, width: 140, height: 42, rotation: 0, capacity: 0, assignedGuestIds: [] },
      ],
      updatedAt: nowIso(2),
    };
    // Back-fill assignedTableId on guests
    plan.elements.forEach((el) => {
      el.assignedGuestIds.forEach((gid) => {
        const g = guests.find((x) => x.id === gid);
        if (g && pi === 0) g.assignedTableId = el.id;
      });
    });
    return plan;
  });

  // Invitations
  const invitations: InvitationRecord[] = projects.slice(0, 6).map((p, i) => ({
    id: `invrec-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    guestGroup: 'All Invited Families',
    designReference: `DES-INV-2026-0${i + 1}`,
    type: i % 2 === 0 ? 'Printed Invitation' : 'Digital Invitation Reference',
    quantity: Math.round(p.expectedGuestCount * 0.45),
    preparedDate: pastIso(15 + i * 2),
    status: i < 3 ? 'Distribution Recorded — Demo' : 'Prepared',
    notes: 'Demo register — no actual invitations dispatched.',
  }));

  // Catering Plans
  const cateringPlans: CateringPlan[] = events.slice(0, 10).map((ev, i) => {
    const p = projects.find((x) => x.id === ev.projectId)!;
    return {
      id: `cat-${i + 1}`,
      branchId: ev.branchId,
      projectId: ev.projectId,
      eventId: ev.id,
      vendorId: vendors[2 + (i % 3)].id,
      menuCategory: ev.eventType === 'Wedding Ceremony' ? 'Traditional Wedding Lunch' : 'Reception Dinner',
      menuItems: ['Welcome Mocktail', 'Artisan Starters', 'Traditional Main Course', 'Live Chaat Counter', 'Dessert Bar'],
      estimatedAdultCount: Math.round(ev.expectedGuestCount * 0.85),
      estimatedChildCount: Math.round(ev.expectedGuestCount * 0.15),
      confirmedGuestCount: Math.round(ev.expectedGuestCount * 0.72),
      extraAllowance: 25,
      pricePerAttendee: ev.eventType === 'Wedding Ceremony' ? 650 : 950,
      additionalCharges: 35000,
      status: p.status === 'Completed' ? 'Completed' : 'Confirmed — Demo',
      notes: 'Manual planning estimate — allergen/dietary safety not inferred.',
    };
  });

  // Media Deliverables
  const mediaDeliverables: MediaDeliverable[] = projects.slice(0, 8).map((p, i) => ({
    id: `med-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    vendorId: i % 2 === 0 ? 'vnd-6' : 'vnd-7',
    category: i % 2 === 0 ? 'Candid Photography' : 'Wedding Film',
    packageName: i % 2 === 0 ? 'Signature Story Coverage' : '4K Cinema Feature + Teaser',
    shootDate: p.weddingDate,
    agreedCost: i % 2 === 0 ? 195000 : 165000,
    expectedDeliveryDate: format(addDays(new Date(p.weddingDate), 30), 'yyyy-MM-dd'),
    status: p.status === 'Completed' ? 'Delivered — Demo' : i % 3 === 0 ? 'Assigned' : 'Planned',
    notes: 'Demo deliverable tracker.',
  }));

  // Entertainment
  const entertainment: EntertainmentAssignment[] = projects.slice(0, 6).map((p, i) => ({
    id: `ent-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    eventId: events.find((e) => e.projectId === p.id && e.eventType === 'Sangeet')?.id || events.find((e) => e.projectId === p.id)!.id,
    vendorId: ['vnd-10', 'vnd-13', 'vnd-21'][i % 3],
    category: ['DJ', 'Live Music Performers', 'Entertainment Artists'][i % 3],
    description: `${['Sangeet DJ Night', 'Classical Nadhaswaram', 'Acoustic Reception Trio'][i % 3]} — ${p.coupleNames}`,
    date: p.weddingDate,
    startTime: '19:00',
    endTime: '22:30',
    agreedCost: 75000 + i * 15000,
    coordinatorId: 'emp-14',
    status: 'Confirmed — Demo',
    notes: 'Demo entertainment schedule.',
  }));

  // Bridal appointments
  const bridalAppointments: BridalServiceAppointment[] = projects.slice(0, 6).map((p, i) => ({
    id: `brs-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    clientRef: p.coupleNames.split(' & ')[1],
    category: i % 2 === 0 ? 'Bridal Makeup' : 'Hair Styling',
    providerId: i % 2 === 0 ? 'vnd-8' : 'vnd-9',
    location: 'Bridal Suite — Demo Venue',
    date: p.weddingDate,
    startTime: i % 2 === 0 ? '05:00' : '06:00',
    durationMinutes: 120,
    agreedCost: i % 2 === 0 ? 55000 : 28000,
    status: 'Confirmed — Demo',
    notes: 'Demo personal styling appointment.',
  }));

  // Accommodations
  const accommodations: AccommodationArrangement[] = projects.slice(0, 5).map((p, i) => ({
    id: `acc-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    hotelName: ['Saffron Suites Hotel (Demo)', 'Nilgiri Crest Stay (Demo)', 'Coromandel Bay Hotel (Demo)'][i % 3],
    guestGroup: i % 2 === 0 ? 'Outstation Family' : 'VIP Guests',
    checkIn: format(addDays(new Date(p.weddingDate), -1), 'yyyy-MM-dd'),
    checkOut: format(addDays(new Date(p.weddingDate), 2), 'yyyy-MM-dd'),
    roomCategory: i % 2 === 0 ? 'Deluxe Twin' : 'Executive Suite',
    roomCapacity: 2,
    roomsBooked: 12 + i * 4,
    assignedGuestCount: (12 + i * 4) * 2 - 2,
    nightlyRate: 4800 + i * 900,
    bookingRef: `HTL-DEMO-${200 + i}`,
    status: i < 3 ? 'Confirmed — Demo' : 'Held — Demo',
    notes: 'Fictional hotel room block.',
  }));

  // Transports
  const transports: TransportAssignment[] = projects.slice(0, 5).map((p, i) => ({
    id: `trn-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    guestGroup: 'Airport / Station Arrivals',
    pickupLocation: 'Airport Terminal (Placeholder)',
    destination: venues.find((v) => v.id === p.venueId)?.name || 'Wedding Venue',
    pickupDateTime: `${p.weddingDate}T09:00`,
    passengerCount: 14,
    vehicleCategory: i % 2 === 0 ? 'Tempo Traveller (17-seater)' : 'Luxury Sedan Fleet',
    vehicleCapacity: i % 2 === 0 ? 17 : 12,
    providerName: 'Horizon Travel Coaches',
    estimatedCharge: 18500 + i * 3500,
    coordinatorId: 'emp-5',
    status: i < 2 ? 'Confirmed — Demo' : 'Assigned',
    notes: 'Demo logistics schedule.',
  }));

  // Rental Assets
  const rentalAssets: RentalAsset[] = [
    { id: 'ast-1', code: 'AST-001', name: 'Gold Chiavari Banquet Chairs', category: 'Chairs', ownership: 'In-House', availableQty: 350, reservedQty: 180, rentalCost: 140, storageLocation: 'Erode Warehouse A', status: 'Active' },
    { id: 'ast-2', code: 'AST-002', name: '6ft Round Dining Tables', category: 'Tables', ownership: 'In-House', availableQty: 50, reservedQty: 24, rentalCost: 450, storageLocation: 'Erode Warehouse A', status: 'Active' },
    { id: 'ast-3', code: 'AST-003', name: 'Ivory Velvet Lounge Sofas', category: 'Sofas', ownership: 'In-House', availableQty: 20, reservedQty: 8, rentalCost: 2200, storageLocation: 'Coimbatore Depot', status: 'Active' },
    { id: 'ast-4', code: 'AST-004', name: 'Brass Urli & Lantern Set', category: 'Decorative Props', ownership: 'In-House', availableQty: 60, reservedQty: 28, rentalCost: 320, storageLocation: 'Erode Warehouse B', status: 'Active' },
    { id: 'ast-5', code: 'AST-005', name: 'Warm LED Uplight Fixtures', category: 'Lighting Fixtures', ownership: 'External Rental', availableQty: 80, reservedQty: 40, rentalCost: 550, storageLocation: 'Partner Depot', status: 'Active' },
    { id: 'ast-6', code: 'AST-006', name: 'Modular Stage Deck Panels', category: 'Stage Elements', ownership: 'External Rental', availableQty: 30, reservedQty: 16, rentalCost: 1800, storageLocation: 'Partner Depot', status: 'Active' },
  ];

  const assetReservations: AssetReservation[] = projects.slice(0, 4).map((p, i) => ({
    id: `ar-${i + 1}`,
    branchId: p.branchId,
    projectId: p.id,
    eventId: events.find((e) => e.projectId === p.id)!.id,
    assetId: rentalAssets[i % rentalAssets.length].id,
    quantity: 12 + i * 6,
    date: p.weddingDate,
    status: i === 0 ? 'Issued' : 'Reserved',
    damageAdjustment: 0,
    notes: 'Demo equipment reservation.',
  }));

  // Event-Day Run Sheets
  const runSheetBlocks = [
    ['05:30', 'Venue Access Recorded', 'Main Hall', 'emp-3', 'High'],
    ['06:00', 'Decoration & Stage Setup Check', 'Main Hall', 'emp-11', 'Urgent'],
    ['06:45', 'Catering Preparation Coordination', 'Kitchen Annex', 'emp-4', 'High'],
    ['07:15', 'Photography & Cinema Team Arrival', 'Bridal Suite', 'emp-1', 'Medium'],
    ['07:30', 'Guest Reception & Seating', 'Main Entrance', 'emp-5', 'High'],
    ['08:15', 'Ceremony Coordination', 'Main Stage', 'emp-1', 'Urgent'],
    ['10:45', 'Traditional Meal Service Coordination', 'Dining Hall', 'emp-3', 'High'],
    ['12:30', 'Mid-day Transition & Turnover', 'Main Hall', 'emp-18', 'Medium'],
    ['18:30', 'Reception Entertainment Sound Check', 'Ballroom', 'emp-14', 'High'],
    ['19:00', 'Reception Doors Open', 'Ballroom', 'emp-5', 'High'],
    ['22:30', 'Venue Handover Record', 'Management Office', 'emp-3', 'Medium'],
  ] as const;
  const runSheetItems: RunSheetItem[] = [];
  projects.slice(0, 4).forEach((p, pi) => {
    const ev = events.find((e) => e.projectId === p.id && e.eventType === 'Wedding Ceremony') || events.find((e) => e.projectId === p.id)!;
    runSheetBlocks.forEach(([timeBlock, activity, location, coord, prio], ri) => {
      runSheetItems.push({
        id: `rs-${pi}-${ri}`,
        branchId: p.branchId,
        projectId: p.id,
        eventId: ev.id,
        timeBlock,
        activity,
        location,
        coordinatorId: coord,
        vendorId: ri === 1 ? 'vnd-1' : ri === 2 ? 'vnd-3' : ri === 3 ? 'vnd-6' : undefined,
        priority: prio,
        status: ri < 2 ? 'Completed' : ri === 2 ? 'In Progress' : ri === 3 ? 'Ready — Administrative' : 'Scheduled',
        notes: 'Administrative demo run sheet entry.',
      });
    });
  });

  // Invoices, Milestones, Payments
  const invoices: Invoice[] = [];
  const paymentMilestones: PaymentMilestone[] = [];
  const payments: Payment[] = [];
  let invIdx = 1;
  let payIdx = 1;
  projects.forEach((p, pi) => {
    const isClosed = p.status === 'Completed' || p.status === 'Closed';
    const invTotal = p.planningFee;
    const invId = `inv-${invIdx}`;
    const invRef = `INV-${year}-${String(invIdx).padStart(5, '0')}`;
    const paidAmt = isClosed ? Math.round(invTotal * 1.18) : Math.round(invTotal * 1.18 * (pi % 2 === 0 ? 0.55 : 0.35));

    invoices.push({
      id: invId,
      reference: invRef,
      branchId: p.branchId,
      clientId: p.clientId,
      projectId: p.id,
      coupleNames: p.coupleNames,
      items: [
        { id: `il-${invIdx}-1`, description: `${p.projectType} — Planning & Coordination Fee`, quantity: 1, unitPrice: invTotal, discount: 0 },
      ],
      taxRate: 18,
      issueDate: pastIso(45 - pi),
      dueDate: isoDate(isClosed ? -15 : 15),
      status: isClosed ? 'Paid' : pi === 3 ? 'Overdue' : 'Partially Paid',
      notes: 'Demonstration invoice — not a tax-compliant GST invoice.',
      createdAt: nowIso(45 - pi),
    });

    const splits = [
      ['Initial Booking Deposit', 20, -40],
      ['Planning Milestone', 25, -20],
      ['Vendor Confirmation Milestone', 25, -5],
      ['Pre-wedding Payment', 20, 10],
      ['Final Settlement', 10, 25],
    ] as const;
    splits.forEach(([label, pct, dayOffset], si) => {
      const mAmt = Math.round((invTotal * 1.18 * pct) / 100);
      const isPaid = isClosed || si < (pi % 2 === 0 ? 2 : 1);
      paymentMilestones.push({
        id: `pm-${pi}-${si}`,
        branchId: p.branchId,
        projectId: p.id,
        clientId: p.clientId,
        label,
        percentage: pct,
        amount: mAmt,
        dueDate: isoDate(dayOffset),
        paidAmount: isPaid ? mAmt : 0,
        status: isPaid ? 'Paid' : dayOffset < 0 ? 'Overdue' : 'Pending',
      });
    });

    payments.push({
      id: `pay-${payIdx}`,
      reference: `RCT-${year}-${String(payIdx).padStart(5, '0')}`,
      branchId: p.branchId,
      clientId: p.clientId,
      projectId: p.id,
      invoiceId: invId,
      amount: paidAmt,
      date: pastIso(15 + pi),
      method: deterministic(['UPI — Simulated', 'Bank Transfer — Simulated', 'Card — Simulated', 'Cash — Demo'] as const, pi),
      transactionRef: `TXN-SIM-${10000 + payIdx}`,
      isDeposit: !isClosed,
      notes: 'Simulated payment receipt.',
      createdAt: nowIso(15 + pi),
    });
    invIdx++;
    payIdx++;
  });

  // Vendor Bills
  const vendorBills: VendorBill[] = vendorAssignments.slice(0, 24).map((va, i) => {
    const isClosed = va.status === 'Closed';
    const billed = va.agreedCost;
    const paid = isClosed ? billed : Math.round(billed * (i % 3 === 0 ? 0.5 : 0.25));
    return {
      id: `vb-${i + 1}`,
      reference: `BILL-${year}-${String(i + 1).padStart(5, '0')}`,
      branchId: va.branchId,
      projectId: va.projectId,
      vendorId: va.vendorId,
      workOrderRef: va.workOrderRef,
      agreedCost: va.agreedCost,
      billedAmount: billed,
      paidAmount: paid,
      dueDate: isoDate(isClosed ? -10 : 7 + (i % 15)),
      status: isClosed ? 'Paid' : i % 5 === 0 ? 'Overdue' : paid > 0 ? 'Partial' : 'Pending',
      notes: 'Fictional vendor bill record.',
      createdAt: nowIso(20 - (i % 12)),
    };
  });

  // Expenses
  const expCats = ['Staff Travel', 'Vendor Coordination', 'Office Expenses', 'Site Visits', 'Printing', 'Hospitality', 'Equipment Rentals'];
  const expenses: Expense[] = Array.from({ length: 24 }, (_, i) => {
    const isOverhead = i % 4 === 0;
    const p = projects[i % projects.length];
    return {
      id: `exp-${i + 1}`,
      reference: `EXP-${year}-${String(i + 1).padStart(5, '0')}`,
      branchId: isOverhead ? 'br-erode' : p.branchId,
      projectId: isOverhead ? undefined : p.id,
      category: expCats[i % expCats.length],
      date: pastIso(i * 2),
      description: isOverhead ? `Branch monthly ${expCats[i % expCats.length].toLowerCase()}` : `${expCats[i % expCats.length]} for ${p.coupleNames}`,
      amount: isOverhead ? 12000 + (i % 5) * 4500 : 4500 + (i % 6) * 3200,
      payee: isOverhead ? 'General Supplier (Demo)' : 'Field Coordinator (Demo)',
      paymentMethod: i % 2 === 0 ? 'UPI — Simulated' : 'Bank Transfer — Simulated',
      receiptRef: `REC-${2000 + i}`,
      isOverhead,
      status: i < 16 ? 'Paid' : i < 20 ? 'Approved' : 'Pending Approval',
      createdAt: nowIso(i * 2),
    };
  });

  // Refunds (sample cancellation record)
  const refunds: RefundRecord[] = [
    {
      id: 'ref-1',
      reference: `REF-${year}-00001`,
      branchId: 'br-cbe',
      projectId: 'prj-8',
      clientId: 'clt-8',
      cancellationDate: pastIso(14),
      reason: 'Date postponed beyond calendar window (demo)',
      recordedPayments: 120000,
      vendorLiabilities: 25000,
      approvedDeductions: 15000,
      refundAmount: 80000,
      status: 'Approved',
      notes: 'Demonstration refund record — not legal policy advice.',
      createdAt: nowIso(14),
    },
  ];

  // Attendance & Leave & Payroll
  const attendance: AttendanceRecord[] = employees.slice(0, 12).map((e, i) => ({
    id: `att-${i + 1}`,
    branchId: e.branchId,
    employeeId: e.id,
    date: isoDate(0),
    status: i === 5 ? 'On Leave' : i === 9 ? 'Remote' : 'Present',
    checkIn: i === 5 ? undefined : '09:30',
    checkOut: i === 5 ? undefined : '18:30',
  }));

  const leaveRequests: LeaveRequest[] = [
    { id: 'lv-1', branchId: 'br-erode', employeeId: 'emp-6', leaveType: 'Casual', startDate: isoDate(0), endDate: isoDate(1), reason: 'Personal family event (demo)', status: 'Approved' },
    { id: 'lv-2', branchId: 'br-cbe', employeeId: 'emp-11', leaveType: 'Sick', startDate: isoDate(3), endDate: isoDate(4), reason: 'Medical rest (demo)', status: 'Pending' },
    { id: 'lv-3', branchId: 'br-chn', employeeId: 'emp-14', leaveType: 'Earned', startDate: isoDate(10), endDate: isoDate(14), reason: 'Planned annual leave (demo)', status: 'Pending' },
  ];

  const currentPeriod = format(TODAY, 'yyyy-MM');
  const payroll: PayrollRecord[] = employees.map((e, i) => {
    const deductions = Math.round(e.basicSalary * 0.05);
    const grossPay = e.basicSalary + e.allowances;
    return {
      id: `pr-${i + 1}`,
      branchId: e.branchId,
      employeeId: e.id,
      period: currentPeriod,
      basicSalary: e.basicSalary,
      allowances: e.allowances,
      deductions,
      grossPay,
      netPay: grossPay - deductions,
      status: i < 10 ? 'Paid — Demo' : 'Approved',
      paidDate: i < 10 ? pastIso(2) : undefined,
    };
  });

  // Feedback
  const feedback: FeedbackRecord[] = [
    { id: 'fb-1', branchId: 'br-erode', projectId: 'prj-7', targetType: 'Client', targetName: 'Pranav & Shreya', category: 'Overall Experience', rating: 5, comments: 'Every ceremony ran smoothly and the floral design exceeded our expectations. (Demo)', date: pastIso(10) },
    { id: 'fb-2', branchId: 'br-cbe', projectId: 'prj-8', targetType: 'Client', targetName: 'Rishi & Harshini', category: 'Budget Management', rating: 4.5, comments: 'Clear visibility on estimates versus actuals throughout planning. (Demo)', date: pastIso(22) },
    { id: 'fb-3', branchId: 'br-erode', projectId: 'prj-7', targetType: 'Vendor', targetName: 'Aaradhana Floral & Decor', category: 'Design and Decoration', rating: 4.8, comments: 'Setup completed on schedule with polished finishing. (Demo)', date: pastIso(12) },
  ];

  // Notifications
  const notifications: NotificationItem[] = [
    { id: 'not-1', branchId: 'br-erode', title: 'Upcoming Wedding in 4 Days', message: 'Sanjay & Kavya — Intimate Family Wedding run sheet is ready for final review.', category: 'Event', severity: 'warning', link: '/run-sheet', isRead: false, createdAt: nowIso(0) },
    { id: 'not-2', branchId: 'br-erode', title: 'Client Payment Milestone Overdue', message: 'Vikram & Ananya have an overdue invoice balance.', category: 'Finance', severity: 'danger', link: '/billing', isRead: false, createdAt: nowIso(0) },
    { id: 'not-3', branchId: 'br-chn', title: 'Moodboard Awaiting Client Review', message: 'Aditya & Priya — Luxury Resort Celebration v2 awaits demo approval.', category: 'Design', severity: 'info', link: '/moodboards', isRead: false, createdAt: nowIso(1) },
    { id: 'not-4', branchId: 'br-erode', title: 'Vendor Confirmation Pending', message: 'Kaveri Royal Catering awaiting confirmation for Arjun & Meera.', category: 'Vendors', severity: 'warning', link: '/vendor-assignments', isRead: false, createdAt: nowIso(1) },
    { id: 'not-5', branchId: 'br-cbe', title: 'New Wedding Enquiry', message: 'A new consultation request was recorded in Coimbatore branch.', category: 'CRM', severity: 'success', link: '/leads', isRead: true, createdAt: nowIso(2) },
  ];

  // Activity Logs
  const activityLogs: ActivityLog[] = [
    { id: 'act-1', branchId: 'br-erode', module: 'Projects', action: 'Created', recordRef: 'WED-' + year + '-00001', userRole: 'Super Administrator', description: 'Created wedding project Arjun & Meera — Elegant Garden Wedding', timestamp: nowIso(0) },
    { id: 'act-2', branchId: 'br-erode', module: 'Finance', action: 'Payment Recorded', recordRef: 'RCT-' + year + '-00001', userRole: 'Accountant', description: 'Recorded simulated booking deposit from Arjun Family', timestamp: nowIso(1) },
    { id: 'act-3', branchId: 'br-chn', module: 'Moodboards', action: 'Revision Saved', recordRef: 'MB-003', userRole: 'Creative Director', description: 'Saved revision v2 for Aditya & Priya palette & florals', timestamp: nowIso(1) },
    { id: 'act-4', branchId: 'br-cbe', module: 'Vendors', action: 'Assigned', recordRef: 'WO-' + year + '-00004', userRole: 'Vendor Coordinator', description: 'Issued demo work order to Lumiere Lens Studios', timestamp: nowIso(2) },
    { id: 'act-5', branchId: 'br-erode', module: 'Guests', action: 'Seating Updated', recordRef: 'SEAT-001', userRole: 'Guest Relations Executive', description: 'Updated VIP and family table assignments for Reception', timestamp: nowIso(2) },
  ];

  const counters: ReferenceCounter[] = [
    { key: 'lead', prefix: 'LEAD', lastNumber: leads.length, includeYear: false },
    { key: 'client', prefix: 'CLT', lastNumber: clients.length, includeYear: false },
    { key: 'project', prefix: 'WED', lastNumber: projects.length, includeYear: true },
    { key: 'event', prefix: 'EVT', lastNumber: events.length, includeYear: true },
    { key: 'proposal', prefix: 'PROP', lastNumber: proposals.length, includeYear: true },
    { key: 'quotation', prefix: 'QUO', lastNumber: quotations.length, includeYear: true },
    { key: 'budget', prefix: 'BDG', lastNumber: budgetItems.length, includeYear: true },
    { key: 'vendor', prefix: 'VND', lastNumber: vendors.length, includeYear: false },
    { key: 'venue', prefix: 'VEN', lastNumber: venues.length, includeYear: false },
    { key: 'workOrder', prefix: 'WO', lastNumber: vendorAssignments.length, includeYear: true },
    { key: 'guest', prefix: 'GST', lastNumber: guests.length, includeYear: false },
    { key: 'task', prefix: 'TASK', lastNumber: tasks.length, includeYear: true },
    { key: 'invoice', prefix: 'INV', lastNumber: invoices.length, includeYear: true },
    { key: 'receipt', prefix: 'RCT', lastNumber: payments.length, includeYear: true },
    { key: 'vendorBill', prefix: 'BILL', lastNumber: vendorBills.length, includeYear: true },
    { key: 'expense', prefix: 'EXP', lastNumber: expenses.length, includeYear: true },
    { key: 'refund', prefix: 'REF', lastNumber: refunds.length, includeYear: true },
    { key: 'employee', prefix: 'EMP', lastNumber: employees.length, includeYear: false },
    { key: 'consultation', prefix: 'CON', lastNumber: consultations.length, includeYear: true },
    { key: 'vendorQuote', prefix: 'VQ', lastNumber: vendorQuotations.length, includeYear: true },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.companyProfile.put(companyProfile);
    await db.appSettings.put(appSettings);
    await db.branches.bulkPut(branches);
    await db.referenceCounters.bulkPut(counters);
    await db.employees.bulkPut(employees);
    await db.servicePackages.bulkPut(servicePackages);
    await db.venues.bulkPut(venues);
    await db.vendors.bulkPut(vendors);
    await db.clients.bulkPut(clients);
    await db.projects.bulkPut(projects);
    await db.leads.bulkPut(leads);
    await db.consultations.bulkPut(consultations);
    await db.followUps.bulkPut(followUps);
    await db.proposals.bulkPut(proposals);
    await db.quotations.bulkPut(quotations);
    await db.events.bulkPut(events);
    await db.tasks.bulkPut(tasks);
    await db.budgetItems.bulkPut(budgetItems);
    await db.venueReservations.bulkPut(venueReservations);
    await db.vendorQuotations.bulkPut(vendorQuotations);
    await db.vendorAssignments.bulkPut(vendorAssignments);
    await db.moodboards.bulkPut(moodboards);
    await db.decorations.bulkPut(decorations);
    await db.guests.bulkPut(guests);
    await db.rsvpRecords.bulkPut(rsvpRecords);
    await db.seatingPlans.bulkPut(seatingPlans);
    await db.invitations.bulkPut(invitations);
    await db.cateringPlans.bulkPut(cateringPlans);
    await db.mediaDeliverables.bulkPut(mediaDeliverables);
    await db.entertainment.bulkPut(entertainment);
    await db.bridalAppointments.bulkPut(bridalAppointments);
    await db.accommodations.bulkPut(accommodations);
    await db.transports.bulkPut(transports);
    await db.rentalAssets.bulkPut(rentalAssets);
    await db.assetReservations.bulkPut(assetReservations);
    await db.runSheetItems.bulkPut(runSheetItems);
    await db.invoices.bulkPut(invoices);
    await db.paymentMilestones.bulkPut(paymentMilestones);
    await db.payments.bulkPut(payments);
    await db.vendorBills.bulkPut(vendorBills);
    await db.expenses.bulkPut(expenses);
    await db.refunds.bulkPut(refunds);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payroll.bulkPut(payroll);
    await db.feedback.bulkPut(feedback);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });
}
