export interface PayStubData {
  employeeName: string;
  employeeAddress: string;
  employeeSSN: string;
  companyName: string;
  companyAddress: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  hoursWorked: number;
  hourlyRate: number;
  grossPay: number;
  taxAmount: number;
  netPay: number;
}

export interface PaymentData {
  transactionId: string;
  amount: number;
  currency: string;
  timestamp: string;
}