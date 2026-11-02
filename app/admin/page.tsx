"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { useLanguage } from "@/hooks/use-language"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Users,
  Building,
  TrendingUp,
  Search,
  Filter,
  Download,
  Eye,
  Edit,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Calendar,
} from "lucide-react"
import type { StudentRecord } from "@/features/student/types"
import type { AdminStat } from "@/features/administration/types"

export default function AdminPortal() {
  const { t } = useLanguage()
  const [searchTerm, setSearchTerm] = useState("")

  // Mock student data
  const students: StudentRecord[] = [
    {
      id: "STU001",
      name: "Priya Sharma",
      email: "priya.sharma@email.com",
      phone: "+91 9876543210",
      college: "IIT Delhi",
      degree: "B.Tech",
      specialization: "Computer Science",
      year: "3rd Year",
      cgpa: "8.5",
      city: "Delhi",
      state: "Delhi",
      status: "Active",
      appliedInternships: 5,
      registrationDate: "2024-01-15",
    },
    {
      id: "STU002",
      name: "Rahul Patel",
      email: "rahul.patel@email.com",
      phone: "+91 9876543211",
      college: "NIT Surat",
      degree: "B.Tech",
      specialization: "Information Technology",
      year: "4th Year",
      cgpa: "7.8",
      city: "Surat",
      state: "Gujarat",
      status: "Placed",
      appliedInternships: 8,
      registrationDate: "2024-01-10",
    },
    {
      id: "STU003",
      name: "Anjali Singh",
      email: "anjali.singh@email.com",
      phone: "+91 9876543212",
      college: "Delhi University",
      degree: "BBA",
      specialization: "Marketing",
      year: "2nd Year",
      cgpa: "8.2",
      city: "Delhi",
      state: "Delhi",
      status: "Active",
      appliedInternships: 3,
      registrationDate: "2024-02-01",
    },
    {
      id: "STU004",
      name: "Vikram Kumar",
      email: "vikram.kumar@email.com",
      phone: "+91 9876543213",
      college: "Anna University",
      degree: "B.Com",
      specialization: "Finance",
      year: "3rd Year",
      cgpa: "7.9",
      city: "Chennai",
      state: "Tamil Nadu",
      status: "Interview",
      appliedInternships: 6,
      registrationDate: "2024-01-20",
    },
  ]

  const stats: AdminStat[] = [
    {
      title: "Total Students",
      value: "50,247",
      change: "+12%",
      icon: <Users className="h-8 w-8 text-blue-600" />,
    },
    {
      title: "Partner Companies",
      value: "5,124",
      change: "+8%",
      icon: <Building className="h-8 w-8 text-green-600" />,
    },
    {
      title: "Successful Placements",
      value: "25,891",
      change: "+15%",
      icon: <TrendingUp className="h-8 w-8 text-purple-600" />,
    },
    {
      title: "Active Applications",
      value: "8,456",
      change: "+5%",
      icon: <GraduationCap className="h-8 w-8 text-orange-600" />,
    },
  ]

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.college.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-blue-100 text-blue-800"
      case "Placed":
        return "bg-green-100 text-green-800"
      case "Interview":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Portal</h1>
            <p className="text-gray-600">Manage students, internships, and monitor program performance</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <Card key={index} className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                      <p className="text-sm text-green-600">{stat.change} from last month</p>
                    </div>
                    {stat.icon}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Tabs defaultValue="students" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="students">Student Management</TabsTrigger>
              <TabsTrigger value="internships">Internship Management</TabsTrigger>
              <TabsTrigger value="analytics">Analytics & Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="students">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <CardTitle className="text-2xl">Student Database</CardTitle>
                      <CardDescription>Manage and monitor student registrations and applications</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <Filter className="h-4 w-4 mr-2" />
                        Filter
                      </Button>
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search students by name, email, or college..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    {filteredStudents.map((student) => (
                      <Card key={student.id} className="border border-gray-200">
                        <CardContent className="p-6">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-900">{student.name}</h3>
                                  <p className="text-sm text-gray-600">ID: {student.id}</p>
                                </div>
                                <Badge className={getStatusColor(student.status)}>{student.status}</Badge>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                                <div className="flex items-center gap-2">
                                  <Mail className="h-4 w-4 text-gray-400" />
                                  <span>{student.email}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Phone className="h-4 w-4 text-gray-400" />
                                  <span>{student.phone}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-4 w-4 text-gray-400" />
                                  <span>
                                    {student.city}, {student.state}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <GraduationCap className="h-4 w-4 text-gray-400" />
                                  <span>
                                    {student.degree} - {student.specialization}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4 text-gray-400" />
                                  <span>
                                    {student.year} | CGPA: {student.cgpa}
                                  </span>
                                </div>
                                <div className="text-gray-600">
                                  <span>Applications: {student.appliedInternships}</span>
                                </div>
                              </div>

                              <div className="mt-3 text-xs text-gray-500">
                                College: {student.college} | Registered: {student.registrationDate}
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4 mr-2" />
                                View
                              </Button>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="internships">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Internship Management</CardTitle>
                  <CardDescription>Manage internship postings and applications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Building className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Internship Management</h3>
                    <p className="text-gray-600 mb-6">Create and manage internship opportunities for students</p>
                    <Button className="bg-blue-600 hover:bg-blue-700">Add New Internship</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Analytics & Reports</CardTitle>
                  <CardDescription>View detailed analytics and generate reports</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics Dashboard</h3>
                    <p className="text-gray-600 mb-6">Comprehensive analytics and reporting tools</p>
                    <Button className="bg-blue-600 hover:bg-blue-700">Generate Report</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
