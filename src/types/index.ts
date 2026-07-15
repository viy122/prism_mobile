export type UserRole =
  | 'Office Head / Dean'
  | 'Finance Office'
  | 'Procurement Office'
  | 'Chancellor'
  | 'Vice Chancellor'
  | 'Accounting Office'
  | 'BAC'
  | 'Cashier'
  | 'System Administrator';

export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  employee_number: string;
  office_id: number;
  office: string;
  office_code: string;
  position_title: string;
  role: UserRole;
  account_status: 'active' | 'inactive';
}

export type ProposalStatus = 'draft' | 'submitted' | 'endorsed' | 'approved' | 'returned';
export type PRStatus = 'draft' | 'pending' | 'in_progress' | 'completed' | 'delayed';

export interface MarketReference {
  id: number;
  supplier_name: string;
  source_type: string;
  source_url: string;
  title: string;
  price: number;
  currency: string;
  date_accessed: string;
  match_status: 'matched' | 'partial' | 'unmatched';
  is_selected: boolean;
  remarks: string | null;
}

export interface BudgetProposalItem {
  id: number;
  budget_proposal_id: number;
  code: string;
  name: string;
  description: string;
  category: string;
  quantity: number;
  unit: string;
  estimated_unit_cost: number;
  estimated_total_cost: number;
  approved_budget: number;
  target_quarter: string;
  ppmp_category: string;
  status: string;
  remarks: string | null;
  market_references: MarketReference[];
}

export interface BudgetProposalReview {
  id: number;
  action: string;
  status_from: ProposalStatus;
  status_to: ProposalStatus;
  remarks: string | null;
  reviewed_by: string;
  role: string;
  reviewed_at: string;
}

export interface BudgetProposal {
  id: number;
  office_id: number;
  office: string;
  office_code: string;
  code: string;
  title: string;
  description: string;
  fiscal_year: number;
  total_estimated_cost: number;
  approved_budget: number;
  status: ProposalStatus;
  remarks: string | null;
  created_by: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
  items: BudgetProposalItem[];
  reviews: BudgetProposalReview[];
}

export interface PurchaseRequestItem {
  id: number;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  estimated_unit_cost: number;
  estimated_total_cost: number;
}

export interface ProcurementStatusUpdate {
  id: number;
  status: string;
  remarks: string | null;
  updated_by: string;
  created_at: string;
}

export interface PurchaseRequest {
  id: number;
  office_id: number;
  office: string;
  office_code: string;
  number: string;
  title: string;
  description: string;
  fiscal_year: number;
  total_amount: number;
  status: PRStatus;
  remarks: string | null;
  created_by: string;
  submitted_at: string | null;
  approved_at: string | null;
  items: PurchaseRequestItem[];
  status_updates: ProcurementStatusUpdate[];
}

export interface AnnualProcurementPlanItem {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  estimated_total_cost: number;
  procurement_mode: string;
  target_quarter: string;
  status: string;
  office: string;
}

export interface OfficeReport {
  id: number;
  code: string;
  name: string;
  total_proposed: number;
  approved_budget: number;
  utilized: number;
  utilization_rate: number;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
}

export interface MarketSearchResult {
  id: number;
  supplier_name: string;
  source_type: string;
  title: string;
  price: number;
  currency: string;
  match_status: 'matched' | 'partial' | 'unmatched';
  specifications: string;
  date_accessed: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: 'proposal_submitted' | 'proposal_endorsed' | 'proposal_approved' | 'proposal_returned' | 'pr_updated' | 'pr_completed' | 'reminder' | 'system';
  title: string;
  message: string;
  action_url: string | null;
  read_at: string | null;
  created_at: string;
}
