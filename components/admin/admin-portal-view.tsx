"use client"

import { useState, useEffect, useCallback } from "react"
import { Header } from "@/components/header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Briefcase,
  Building,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Archive,
  Search,
  Filter,
  Plus,
  Edit,
  ExternalLink,
  AlertTriangle,
  History,
  XCircle,
  Eye,
  RefreshCw,
  Loader2,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import {
  getAdminDashboardStatsAction,
  getAdminOpportunitiesAction,
  createListingAction,
  updateListingAction,
  verifyListingAction,
  rejectListingAction,
  archiveListingAction,
  togglePublishListingAction,
  getAdminAuditLogsAction,
  type AdminDashboardStats,
  type CreateInternshipInput,
} from "@/features/admin/actions"
import type { VerificationStatus, OrganizationType, WorkMode, EngagementType, WorkSchedule } from "@/lib/db"

interface AdminPortalViewProps {
  adminUser: {
    id: string
    email: string
    role: string
  }
}

export function AdminPortalView({ adminUser }: AdminPortalViewProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)

  // Opportunities state
  const [opportunities, setOpportunities] = useState<any[]>([])
  const [isLoadingOpportunities, setIsLoadingOpportunities] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [verificationFilter, setVerificationFilter] = useState<string>("all")
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  })

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [isLoadingAudit, setIsLoadingAudit] = useState(false)
  const [auditPage, setAuditPage] = useState(1)
  const [auditTotalPages, setAuditTotalPages] = useState(1)

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isVerifyOpen, setIsVerifyOpen] = useState(false)
  const [isArchiveOpen, setIsArchiveOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Selected opportunity for edit / verify / archive
  const [selectedOpportunity, setSelectedOpportunity] = useState<any | null>(null)

  // Form states
  const [formData, setFormData] = useState<CreateInternshipInput>({
    title: "",
    organization: "",
    organizationType: "CORPORATE",
    description: "",
    sector: "Technology",
    workMode: "ONSITE",
    location: "",
    engagementType: "INTERNSHIP",
    workSchedule: "FULL_TIME",
    duration: "3 months",
    stipendAmount: 15000,
    isPaid: true,
    applicationDeadline: "",
    sourceOrganization: "Direct Employer",
    sourceType: "Company Portal",
    sourceUrl: "",
    applicationUrl: "",
    requiredSkills: [],
    mandatoryEducations: [],
  })

  const [skillsInput, setSkillsInput] = useState("")
  const [educationInput, setEducationInput] = useState("")

  // Verification modal state
  const [verifyStatusChoice, setVerifyStatusChoice] = useState<VerificationStatus>("INDEPENDENTLY_VERIFIED")
  const [verifyEvidenceUrl, setVerifyEvidenceUrl] = useState("")
  const [verifyNotes, setVerifyNotes] = useState("")

  // Archive modal state
  const [archiveReason, setArchiveReason] = useState("")

  // Rejection modal state
  const [isRejectOpen, setIsRejectOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")

  // Fetch Dashboard Stats
  const loadStats = useCallback(async () => {
    setIsLoadingStats(true)
    const res = await getAdminDashboardStatsAction()
    if (res.success && res.stats) {
      setStats(res.stats)
    } else if (res.error) {
      toast.error(res.error)
    }
    setIsLoadingStats(false)
  }, [])

  // Fetch Opportunities
  const loadOpportunities = useCallback(async () => {
    setIsLoadingOpportunities(true)
    const res = await getAdminOpportunitiesAction({
      search: searchQuery,
      status: statusFilter as any,
      verificationStatus: verificationFilter as any,
      page,
      pageSize: 10,
    })

    if (res.success && res.opportunities) {
      setOpportunities(res.opportunities)
      if (res.pagination) {
        setPagination(res.pagination)
      }
    } else if (res.error) {
      toast.error(res.error)
    }
    setIsLoadingOpportunities(false)
  }, [searchQuery, statusFilter, verificationFilter, page])

  // Fetch Audit Logs
  const loadAuditLogs = useCallback(async () => {
    setIsLoadingAudit(true)
    const res = await getAdminAuditLogsAction(auditPage, 15)
    if (res.success && res.logs) {
      setAuditLogs(res.logs)
      if (res.pagination) {
        setAuditTotalPages(res.pagination.totalPages)
      }
    } else if (res.error) {
      toast.error(res.error)
    }
    setIsLoadingAudit(false)
  }, [auditPage])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    if (activeTab === "opportunities" || activeTab === "pending") {
      loadOpportunities()
    } else if (activeTab === "audit") {
      loadAuditLogs()
    }
  }, [activeTab, loadOpportunities, loadAuditLogs])

  // Handle Create Opportunity
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    const parsedEdu = educationInput
      .split(",")
      .map((e) => e.trim())
      .filter((e) => e.length > 0)

    const res = await createListingAction({
      ...formData,
      requiredSkills: parsedSkills,
      mandatoryEducations: parsedEdu,
    })

    if (res.success) {
      toast.success("Opportunity created successfully! Status: UNVERIFIED")
      setIsCreateOpen(false)
      // Reset form
      setFormData({
        title: "",
        organization: "",
        organizationType: "CORPORATE",
        description: "",
        sector: "Technology",
        workMode: "ONSITE",
        location: "",
        engagementType: "INTERNSHIP",
        workSchedule: "FULL_TIME",
        duration: "3 months",
        stipendAmount: 15000,
        isPaid: true,
        applicationDeadline: "",
        sourceOrganization: "Direct Employer",
        sourceType: "Company Portal",
        sourceUrl: "",
        applicationUrl: "",
        requiredSkills: [],
        mandatoryEducations: [],
      })
      setSkillsInput("")
      setEducationInput("")
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to create opportunity")
    }
    setIsSubmitting(false)
  }

  // Handle Edit Click
  const handleOpenEdit = (opp: any) => {
    setSelectedOpportunity(opp)
    setFormData({
      title: opp.title,
      organization: opp.organization,
      organizationType: opp.organizationType,
      description: opp.description,
      sector: opp.sector,
      workMode: opp.workMode,
      location: opp.location || "",
      engagementType: opp.engagementType,
      workSchedule: opp.workSchedule,
      duration: opp.duration,
      stipendAmount: opp.stipendAmount,
      isPaid: opp.isPaid,
      applicationDeadline: opp.applicationDeadline || "",
      sourceOrganization: opp.sourceOrganization,
      sourceType: opp.sourceType,
      sourceUrl: opp.sourceUrl || "",
      applicationUrl: opp.applicationUrl || "",
    })
    setSkillsInput(opp.requiredSkills?.map((s: any) => s.skillName).join(", ") || "")
    setEducationInput(opp.mandatoryEducations?.map((e: any) => e.degreeName).join(", ") || "")
    setIsEditOpen(true)
  }

  // Handle Edit Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOpportunity) return
    setIsSubmitting(true)

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    const parsedEdu = educationInput
      .split(",")
      .map((e) => e.trim())
      .filter((e) => e.length > 0)

    const res = await updateListingAction(selectedOpportunity.id, {
      ...formData,
      requiredSkills: parsedSkills,
      mandatoryEducations: parsedEdu,
    })

    if (res.success) {
      toast.success("Opportunity updated successfully")
      setIsEditOpen(false)
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to update opportunity")
    }
    setIsSubmitting(false)
  }

  // Handle Open Verify Modal
  const handleOpenVerify = (opp: any) => {
    setSelectedOpportunity(opp)
    setVerifyStatusChoice(
      opp.verificationStatus === "UNVERIFIED" ? "INDEPENDENTLY_VERIFIED" : opp.verificationStatus
    )
    setVerifyEvidenceUrl(opp.verificationEvidenceUrl || opp.sourceUrl || "")
    setVerifyNotes(opp.verificationNotes || "")
    setIsVerifyOpen(true)
  }

  // Handle Verify Submit
  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOpportunity) return
    setIsSubmitting(true)

    const res = await verifyListingAction(
      selectedOpportunity.id,
      verifyStatusChoice,
      verifyEvidenceUrl,
      verifyNotes
    )

    if (res.success) {
      toast.success(`Verification status updated to ${verifyStatusChoice}`)
      setIsVerifyOpen(false)
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to update verification status")
    }
    setIsSubmitting(false)
  }

  // Handle Open Reject Modal
  const handleOpenReject = (opp: any) => {
    setSelectedOpportunity(opp)
    setRejectionReason("")
    setIsRejectOpen(true)
  }

  // Handle Reject Submit
  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOpportunity) return
    setIsSubmitting(true)

    const res = await rejectListingAction(selectedOpportunity.id, rejectionReason)

    if (res.success) {
      toast.success("Opportunity has been rejected")
      setIsRejectOpen(false)
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to reject opportunity")
    }
    setIsSubmitting(false)
  }

  // Handle Open Archive Modal
  const handleOpenArchive = (opp: any) => {
    setSelectedOpportunity(opp)
    setArchiveReason("Expired or closed by employer")
    setIsArchiveOpen(true)
  }

  // Handle Archive Submit
  const handleArchiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOpportunity) return
    setIsSubmitting(true)

    const res = await archiveListingAction(selectedOpportunity.id, archiveReason)

    if (res.success) {
      toast.success("Opportunity archived successfully")
      setIsArchiveOpen(false)
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to archive opportunity")
    }
    setIsSubmitting(false)
  }

  // Handle Toggle Publish
  const handleTogglePublish = async (opp: any) => {
    const isCurrentlyActive = opp.status === "active"
    const nextPublish = !isCurrentlyActive
    const res = await togglePublishListingAction(opp.id, nextPublish)
    if (res.success) {
      toast.success(`Listing set to ${nextPublish ? "active (published)" : "draft"}`)
      loadStats()
      loadOpportunities()
    } else {
      toast.error(res.error || "Failed to toggle publication status")
    }
  }

  const getVerificationBadge = (status: string) => {
    switch (status) {
      case "INDEPENDENTLY_VERIFIED":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">Verified</Badge>
      case "APPLICATION_LINK_CHECKED":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">Link Checked</Badge>
      case "SOURCE_CHECKED":
        return <Badge className="bg-sky-100 text-sky-800 border-sky-300">Source Checked</Badge>
      case "UNVERIFIED":
      default:
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300">Unverified</Badge>
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Active</Badge>
      case "draft":
        return <Badge className="bg-gray-100 text-gray-800">Draft</Badge>
      case "archived":
        return <Badge className="bg-slate-100 text-slate-800">Archived</Badge>
      case "rejected":
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                Admin Management Portal
              </h1>
              <Badge className="bg-blue-600 text-white font-medium">Verified Admin</Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Signed in as <span className="font-semibold text-gray-800">{adminUser.email}</span>. Manage opportunities, verify listings, and inspect audit logs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadStats()
                if (activeTab === "opportunities") loadOpportunities()
                if (activeTab === "audit") loadAuditLogs()
              }}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Opportunity
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white p-1 border shadow-sm rounded-lg flex-wrap">
            <TabsTrigger value="overview" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <Briefcase className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="opportunities" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <Building className="h-4 w-4" />
              All Opportunities
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <ShieldCheck className="h-4 w-4" />
              Pending Verification
              {stats && stats.unverifiedOpportunities > 0 && (
                <span className="ml-1 px-1.5 py-0.2 text-xs bg-amber-200 text-amber-900 rounded-full font-bold">
                  {stats.unverifiedOpportunities}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <History className="h-4 w-4" />
              Audit Logs
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="space-y-6">
            {isLoadingStats ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-gray-600">Total Opportunities</CardTitle>
                      <Briefcase className="h-5 w-5 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">{stats?.totalOpportunities || 0}</div>
                      <p className="text-xs text-gray-500 mt-1">
                        {stats?.activeOpportunities || 0} active, {stats?.draftOpportunities || 0} drafts
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-gray-600">Verified Opportunities</CardTitle>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-emerald-700">{stats?.verifiedOpportunities || 0}</div>
                      <p className="text-xs text-emerald-600 mt-1">Independently verified provenance</p>
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-gray-600">Pending Review</CardTitle>
                      <Clock className="h-5 w-5 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-amber-700">{stats?.unverifiedOpportunities || 0}</div>
                      <p className="text-xs text-amber-600 mt-1">Requires evidence check</p>
                    </CardContent>
                  </Card>

                  <Card className="shadow-sm border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-gray-600">Archived / Rejected</CardTitle>
                      <Archive className="h-5 w-5 text-slate-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-slate-700">
                        {(stats?.archivedOpportunities || 0) + (stats?.rejectedOpportunities || 0)}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">Excluded from public discovery</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Additional metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-4 flex items-center gap-4 bg-white shadow-sm border-gray-200">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-900">{stats?.totalStudents || 0}</div>
                      <div className="text-xs text-gray-500">Registered Students</div>
                    </div>
                  </Card>

                  <Card className="p-4 flex items-center gap-4 bg-white shadow-sm border-gray-200">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                      <History className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-900">{stats?.totalAuditLogs || 0}</div>
                      <div className="text-xs text-gray-500">Admin Actions Logged</div>
                    </div>
                  </Card>

                  <Card className="p-4 flex items-center gap-4 bg-white shadow-sm border-gray-200">
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-900">{stats?.expiredOpportunities || 0}</div>
                      <div className="text-xs text-gray-500">Passed Application Deadlines</div>
                    </div>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>

          {/* TAB 2 & 3: OPPORTUNITIES & PENDING */}
          {(activeTab === "opportunities" || activeTab === "pending") && (
            <TabsContent value={activeTab} className="space-y-4">
              {/* Search & Filters Controls */}
              <Card className="shadow-sm border-gray-200">
                <CardContent className="p-4 space-y-4">
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by title, organization, sector, or city..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setPage(1)
                        }}
                        className="pl-9"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Select
                        value={statusFilter}
                        onValueChange={(val) => {
                          setStatusFilter(val)
                          setPage(1)
                        }}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={verificationFilter}
                        onValueChange={(val) => {
                          setVerificationFilter(val)
                          setPage(1)
                        }}
                      >
                        <SelectTrigger className="w-[170px]">
                          <SelectValue placeholder="Verification" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Verifications</SelectItem>
                          <SelectItem value="UNVERIFIED">Unverified</SelectItem>
                          <SelectItem value="SOURCE_CHECKED">Source Checked</SelectItem>
                          <SelectItem value="APPLICATION_LINK_CHECKED">Link Checked</SelectItem>
                          <SelectItem value="INDEPENDENTLY_VERIFIED">Verified</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Opportunities Table */}
              <Card className="shadow-sm border-gray-200 overflow-hidden">
                {isLoadingOpportunities ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  </div>
                ) : opportunities.length === 0 ? (
                  <div className="text-center py-12 px-4">
                    <Briefcase className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-900">No opportunities found</h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                      No internship opportunities matched your current search and filter criteria.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                      <thead className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-700">
                        <tr>
                          <th className="px-4 py-3">Opportunity</th>
                          <th className="px-4 py-3">Mode & Type</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Verification</th>
                          <th className="px-4 py-3">Deadline</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {opportunities.map((opp) => (
                          <tr key={opp.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-gray-900">{opp.title}</div>
                              <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                                <span>{opp.organization}</span>
                                <span>•</span>
                                <span>{opp.sector}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-gray-900">{opp.workMode}</div>
                              <div className="text-xs text-gray-500">{opp.engagementType}</div>
                            </td>
                            <td className="px-4 py-3">{getStatusBadge(opp.status)}</td>
                            <td className="px-4 py-3">
                              {getVerificationBadge(opp.verificationStatus)}
                              {opp.verifiedByAdmin && (
                                <div className="text-[11px] text-gray-400 mt-0.5">
                                  by {opp.verifiedByAdmin.email}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-xs text-gray-700">{opp.applicationDeadline || "Open"}</div>
                            </td>
                            <td className="px-4 py-3 text-right space-x-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenVerify(opp)}
                                className="h-8 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                Verify
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenEdit(opp)}
                                className="h-8 text-xs text-gray-700 hover:bg-gray-100"
                              >
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleTogglePublish(opp)}
                                className="h-8 text-xs text-slate-600 hover:bg-slate-100"
                              >
                                {opp.status === "active" ? "Draft" : "Publish"}
                              </Button>
                              {opp.status !== "archived" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenArchive(opp)}
                                  className="h-8 text-xs text-amber-600 hover:bg-amber-50"
                                >
                                  Archive
                                </Button>
                              )}
                              {opp.status !== "rejected" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenReject(opp)}
                                  className="h-8 text-xs text-red-600 hover:bg-red-50"
                                >
                                  Reject
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50/50">
                    <div className="text-xs text-gray-500">
                      Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasPreviousPage}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasNextPage}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </TabsContent>
          )}

          {/* TAB 4: AUDIT LOGS */}
          {activeTab === "audit" && (
            <TabsContent value="audit" className="space-y-4">
              <Card className="shadow-sm border-gray-200 overflow-hidden">
                <CardHeader className="bg-white border-b py-4">
                  <CardTitle className="text-base font-bold text-gray-900">System Audit Trail</CardTitle>
                  <CardDescription>
                    Permanent, tamper-proof record of all administrative actions, verifications, and listing mutations.
                  </CardDescription>
                </CardHeader>

                {isLoadingAudit ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div className="text-center py-12 px-4 text-gray-500 text-sm">
                    No administrative audit logs recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                      <thead className="bg-gray-50 border-b text-xs uppercase font-semibold text-gray-700">
                        <tr>
                          <th className="px-4 py-3">Timestamp</th>
                          <th className="px-4 py-3">Admin</th>
                          <th className="px-4 py-3">Action</th>
                          <th className="px-4 py-3">Target Opportunity</th>
                          <th className="px-4 py-3">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                              {new Date(log.createdAt).toLocaleString()}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900 text-xs">{log.adminEmail}</div>
                              <div className="text-[10px] text-gray-400">{log.adminRole}</div>
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="outline" className="text-xs font-mono">
                                {log.action}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {log.internship ? (
                                <span className="font-semibold text-gray-800">{log.internship.title}</span>
                              ) : log.internshipId ? (
                                <span className="text-gray-400 font-mono text-[11px]">{log.internshipId}</span>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600 max-w-xs truncate font-mono">
                              {log.details || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {auditTotalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50/50">
                    <div className="text-xs text-gray-500">
                      Page {auditPage} of {auditTotalPages}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={auditPage <= 1}
                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={auditPage >= auditTotalPages}
                        onClick={() => setAuditPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </main>

      {/* CREATE MODAL */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Internship Opportunity</DialogTitle>
            <DialogDescription>
              Create a new listing in the database. <strong>Security Notice:</strong> New listings are strictly created as <em>UNVERIFIED</em> and must be independently verified.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-title">Internship Title *</Label>
                <Input
                  id="create-title"
                  required
                  placeholder="e.g., Software Engineering Intern"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-org">Organization Name *</Label>
                <Input
                  id="create-org"
                  required
                  placeholder="e.g., Bharat Electronics Limited"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-orgType">Organization Type</Label>
                <Select
                  value={formData.organizationType}
                  onValueChange={(val: any) => setFormData({ ...formData, organizationType: val })}
                >
                  <SelectTrigger id="create-orgType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CORPORATE">Corporate</SelectItem>
                    <SelectItem value="GOVERNMENT">Government</SelectItem>
                    <SelectItem value="PSU">PSU</SelectItem>
                    <SelectItem value="STARTUP">Startup</SelectItem>
                    <SelectItem value="NGO">NGO</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-sector">Industry Sector *</Label>
                <Input
                  id="create-sector"
                  required
                  placeholder="e.g., Technology / Aerospace"
                  value={formData.sector}
                  onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-workMode">Work Mode</Label>
                <Select
                  value={formData.workMode}
                  onValueChange={(val: any) => setFormData({ ...formData, workMode: val })}
                >
                  <SelectTrigger id="create-workMode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ONSITE">On-Site</SelectItem>
                    <SelectItem value="REMOTE">Remote</SelectItem>
                    <SelectItem value="HYBRID">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-location">Location (City, State)</Label>
                <Input
                  id="create-location"
                  placeholder="e.g., Bengaluru, Karnataka"
                  value={formData.location || ""}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-duration">Duration *</Label>
                <Input
                  id="create-duration"
                  required
                  placeholder="e.g., 6 months"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-stipend">Monthly Stipend (INR)</Label>
                <Input
                  id="create-stipend"
                  type="number"
                  placeholder="e.g., 20000"
                  value={formData.stipendAmount || ""}
                  onChange={(e) => setFormData({ ...formData, stipendAmount: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-deadline">Application Deadline</Label>
                <Input
                  id="create-deadline"
                  type="date"
                  value={formData.applicationDeadline || ""}
                  onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-appUrl">Application URL (HTTPS)</Label>
                <Input
                  id="create-appUrl"
                  type="url"
                  placeholder="https://example.com/apply"
                  value={formData.applicationUrl || ""}
                  onChange={(e) => setFormData({ ...formData, applicationUrl: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-sourceOrg">Source Organization *</Label>
                <Input
                  id="create-sourceOrg"
                  required
                  placeholder="e.g., Ministry of Corporate Affairs"
                  value={formData.sourceOrganization}
                  onChange={(e) => setFormData({ ...formData, sourceOrganization: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-sourceType">Source Type *</Label>
                <Input
                  id="create-sourceType"
                  required
                  placeholder="e.g., Government Portal"
                  value={formData.sourceType}
                  onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-sourceUrl">Source URL (HTTPS)</Label>
                <Input
                  id="create-sourceUrl"
                  type="url"
                  placeholder="https://pminternship.mca.gov.in"
                  value={formData.sourceUrl || ""}
                  onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-skills">Required Skills (comma-separated)</Label>
                <Input
                  id="create-skills"
                  placeholder="e.g., Python, SQL, Git"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-edu">Eligible Degrees (comma-separated)</Label>
                <Input
                  id="create-edu"
                  placeholder="e.g., B.Tech, MCA, Diploma in Engineering"
                  value={educationInput}
                  onChange={(e) => setEducationInput(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="create-desc">Description *</Label>
                <Textarea
                  id="create-desc"
                  required
                  rows={3}
                  placeholder="Describe internship role and responsibilities..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Create Opportunity
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* EDIT MODAL */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Opportunity</DialogTitle>
            <DialogDescription>
              Update details for <span className="font-semibold">{selectedOpportunity?.title}</span>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="edit-title">Internship Title</Label>
                <Input
                  id="edit-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-org">Organization</Label>
                <Input
                  id="edit-org"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-duration">Duration</Label>
                <Input
                  id="edit-duration"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-stipend">Monthly Stipend (INR)</Label>
                <Input
                  id="edit-stipend"
                  type="number"
                  value={formData.stipendAmount || ""}
                  onChange={(e) => setFormData({ ...formData, stipendAmount: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-deadline">Application Deadline</Label>
                <Input
                  id="edit-deadline"
                  type="date"
                  value={formData.applicationDeadline || ""}
                  onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="edit-appUrl">Application URL (HTTPS)</Label>
                <Input
                  id="edit-appUrl"
                  type="url"
                  value={formData.applicationUrl || ""}
                  onChange={(e) => setFormData({ ...formData, applicationUrl: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="edit-skills">Required Skills (comma-separated)</Label>
                <Input
                  id="edit-skills"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="edit-desc">Description</Label>
                <Textarea
                  id="edit-desc"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* VERIFY MODAL */}
      <Dialog open={isVerifyOpen} onOpenChange={setIsVerifyOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Verify Opportunity Provenance</DialogTitle>
            <DialogDescription>
              Record administrative verification evidence for <span className="font-semibold">{selectedOpportunity?.title}</span>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerifySubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="verify-status">Verification Level</Label>
              <Select
                value={verifyStatusChoice}
                onValueChange={(val: any) => setVerifyStatusChoice(val)}
              >
                <SelectTrigger id="verify-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INDEPENDENTLY_VERIFIED">Independently Verified (Full Provenance)</SelectItem>
                  <SelectItem value="APPLICATION_LINK_CHECKED">Application Link Checked</SelectItem>
                  <SelectItem value="SOURCE_CHECKED">Source Portal Checked</SelectItem>
                  <SelectItem value="UNVERIFIED">Revoke Verification (Mark Unverified)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verify-evidence">Evidence URL (Official Portal Link)</Label>
              <Input
                id="verify-evidence"
                type="url"
                placeholder="https://official-portal.gov.in/notice"
                value={verifyEvidenceUrl}
                onChange={(e) => setVerifyEvidenceUrl(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="verify-notes">Verification Notes / Authentication Evidence</Label>
              <Textarea
                id="verify-notes"
                placeholder="Document what was checked (e.g., official gazette ref #, ministry circular date, verified career domain)..."
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Administrators must record what was checked. If no official URL is provided, descriptive notes explaining how authenticity was confirmed are required.
              </p>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsVerifyOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Save Verification
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ARCHIVE MODAL */}
      <Dialog open={isArchiveOpen} onOpenChange={setIsArchiveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Archive Opportunity</DialogTitle>
            <DialogDescription>
              Are you sure you want to archive <strong>{selectedOpportunity?.title}</strong>? This listing will be removed from active student recommendations.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleArchiveSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="archive-reason">Reason for Archiving *</Label>
              <Input
                id="archive-reason"
                required
                placeholder="e.g., Application deadline passed, employer withdrew listing"
                value={archiveReason}
                onChange={(e) => setArchiveReason(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsArchiveOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Confirm Archive
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* REJECT MODAL */}
      <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Opportunity Listing</DialogTitle>
            <DialogDescription>
              Reject <strong>{selectedOpportunity?.title}</strong> with an administrative reason.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRejectSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="reject-reason">Rejection Reason *</Label>
              <Textarea
                id="reject-reason"
                required
                placeholder="e.g., Ineligible commercial training course disguised as internship, dead link"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsRejectOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="bg-red-600 hover:bg-red-700 text-white" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Reject Listing
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
