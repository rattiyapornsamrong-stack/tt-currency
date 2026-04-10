// src/types/index.ts

export type Role = 'ADMIN' | 'MANAGER' | 'STAFF'
export type TxType = 'BUY' | 'SELL'
export type TxStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED'
export type BranchStatus = 'ONLINE' | 'OFFLINE' | 'BUSY'

export interface User {
  id: string
  nick: string
  name: string
  role: Role
  branchCode: string
  branchName: string
}

export interface Branch {
  id: string
  code: string
  name: string
  address: string
  status: BranchStatus
}

export interface Currency {
  id: string
  code: string
  flag: string
  name: string
  group: string
  tier: string
  parent: string
  buyRate: number
  sellRate: number
  botRef?: number | null
  updatedAt?: string
}

export interface Transaction {
  id: string
  refNo: string
  type: TxType
  currency: { code: string; flag: string; name: string }
  branch: { code: string; name: string }
  staff: { nick: string }
  foreignAmount: number
  rate: number
  thbAmount: number
  customerName: string
  customerNat: string
  docType: string
  docNumber: string
  remark: string
  kycRequired: boolean
  kycCompleted: boolean
  status: TxStatus
  createdAt: string
}

export interface DashboardStats {
  txToday: number
  buySum: number
  sellSum: number
  total: number
  kycPending: number
  branchCount: number
  branchOnline: number
}

export interface OcrResult {
  docType: string
  surname: string
  givenNames: string
  thaiName: string
  nationality: string
  nationalityCode: string
  docNumber: string
  nationalIdNumber: string
  dateOfBirth: string
  expiryDate: string
  issueDate: string
  sex: string
  placeOfBirth: string
  issuingAuthority: string
  mrzLine1: string
  mrzLine2: string
  address: string
  confidence: number
  warnings: string[]
  isExpired: boolean
  isReadable: boolean
}
