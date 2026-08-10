export type ModuleKey =
  | "dashboard"
  | "guests"
  | "venues"
  | "vendors"
  | "budgetItems"
  | "payments"
  | "tasks"
  | "eventDates"
  | "documents"
  | "notes"
  | "decisions"
  | "settings";

export type Wedding = {
  id: string;
  name: string;
  dateStart: string;
  dateEnd: string;
  expectedGuests: number;
  budgetAgorot: number;
  currency: string;
  language: string;
  createdAt: string;
  updatedAt: string;
};

export type Guest = {
  id: string;
  weddingId: string;
  familyName: string;
  groupName: string;
  firstName: string;
  lastName: string;
  side: "Groom" | "Bride" | "Mutual";
  relationship: string;
  phone: string;
  email: string;
  numberInvited: number;
  numberConfirmed: number;
  rsvpStatus:
    | "Not contacted"
    | "Invitation sent"
    | "Pending"
    | "Confirmed"
    | "Declined";
  adults: number;
  children: number;
  specialMeal: string;
  accessibilityNeeds: string;
  transportNeeded: boolean;
  notes: string;
  tableNumber: string;
  createdAt: string;
  updatedAt: string;
};

export type Venue = {
  id: string;
  weddingId: string;
  name: string;
  city: string;
  address: string;
  contactPerson: string;
  phone: string;
  email: string;
  website: string;
  minimumGuests: number;
  maximumGuests: number;
  pricePerGuestAgorot: number;
  minimumCommitment: number;
  supplierMealPriceAgorot: number;
  childMealPriceAgorot: number;
  vatIncluded: boolean;
  ratingPrice: number;
  ratingFood: number;
  ratingService: number;
  ratingLocation: number;
  ratingParking: number;
  ratingAppearance: number;
  ratingAccessibility: number;
  ratingWinter: number;
  ratingContract: number;
  ratingValue: number;
  isFavorite: boolean;
  status: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type VenueFee = {
  id: string;
  weddingId: string;
  venueId: string;
  name: string;
  amountAgorot: number;
  mandatory: boolean;
  notes: string;
};

export type VenueChecklistItem = {
  id: string;
  weddingId: string;
  venueId: string;
  section: string;
  label: string;
  answer: string;
  completed: boolean;
};

export type Vendor = {
  id: string;
  weddingId: string;
  vendorName: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  website: string;
  quotedPriceAgorot: number;
  agreedPriceAgorot: number;
  depositAgorot: number;
  amountPaidAgorot: number;
  paymentDueDate: string;
  status: string;
  rating: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetItem = {
  id: string;
  weddingId: string;
  category: string;
  description: string;
  plannedAmountAgorot: number;
  actualAmountAgorot: number;
  paidAmountAgorot: number;
  vendorId: string;
  vendorName: string;
  dueDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  id: string;
  weddingId: string;
  vendorId: string;
  vendorName: string;
  description: string;
  amountAgorot: number;
  paymentDate: string;
  dueDate: string;
  paymentMethod: string;
  status: "Upcoming" | "Paid" | "Overdue";
  receiptDocumentId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  weddingId: string;
  title: string;
  category: string;
  description: string;
  assignedTo: string;
  priority: "Low" | "Medium" | "High" | "Critical";
  dueDate: string;
  status: "To Do" | "In Progress" | "Waiting" | "Done";
  linkedVendorId: string;
  linkedVenueId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type EventDate = {
  id: string;
  weddingId: string;
  title: string;
  type: string;
  startDate: string;
  endDate: string;
  startTime: string;
  location: string;
  linkedVendorId: string;
  linkedVenueId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type WeddingDocument = {
  id: string;
  weddingId: string;
  storageKey: string;
  fileName: string;
  title: string;
  type: string;
  mimeType: string;
  sizeBytes: number;
  linkedVendorId: string;
  linkedVenueId: string;
  uploadedAt: string;
  notes: string;
};

export type Note = {
  id: string;
  weddingId: string;
  title: string;
  category: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DecisionOption = {
  id: string;
  decisionId: string;
  label: string;
  notes: string;
  selected: boolean;
};

export type Decision = {
  id: string;
  weddingId: string;
  title: string;
  deadline: string;
  status: "Open" | "In review" | "Decided";
  notes: string;
  finalOptionId: string;
  createdAt: string;
  updatedAt: string;
  options: DecisionOption[];
};

export type Activity = {
  id: string;
  weddingId: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
};

export type AppData = {
  wedding: Wedding;
  guests: Guest[];
  venues: Venue[];
  venueFees: VenueFee[];
  venueChecklistItems: VenueChecklistItem[];
  vendors: Vendor[];
  budgetItems: BudgetItem[];
  payments: Payment[];
  tasks: Task[];
  eventDates: EventDate[];
  documents: WeddingDocument[];
  notes: Note[];
  decisions: Decision[];
  activities: Activity[];
};

export const EMPTY_APP_DATA: AppData = {
  wedding: {
    id: "",
    name: "החתונה שלנו",
    dateStart: "2027-03-07",
    dateEnd: "2027-03-11",
    expectedGuests: 300,
    budgetAgorot: 0,
    currency: "ILS",
    language: "he",
    createdAt: "",
    updatedAt: "",
  },
  guests: [],
  venues: [],
  venueFees: [],
  venueChecklistItems: [],
  vendors: [],
  budgetItems: [],
  payments: [],
  tasks: [],
  eventDates: [],
  documents: [],
  notes: [],
  decisions: [],
  activities: [],
};
