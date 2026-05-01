import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Container, Spinner } from "reactstrap";
import BreadCrumb from "../../Components/Common/BreadCrumb";
import TableContainer from "Components/Common/DynamicPaginationTable";
import { apiClient } from "helpers/api_helper";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { formatDMY } from "@/common/data";
import CandidateName from "@/Components/Common/CandidateName";

// ─── Date helpers ─────────────────────────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, "0");
const now = new Date();
const thisMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
const nextMonth = now.getMonth() === 11
    ? `${now.getFullYear() + 1}-01`
    : `${now.getFullYear()}-${pad(now.getMonth() + 2)}`;

const monthLabel = (m: string) => {
    if (!m) return "";
    const [y, mo] = m.split("-");
    return new Date(Number(y), Number(mo) - 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

// ─── API endpoint map ─────────────────────────────────────────────────────────
const SECTION_API: Record<string, string> = {
    enrollments:   "/closure_enrollments_list",
    revenue:       "/closure_revenue_list",
    installments:  "/closure_installment_list",
    freshpayments: "/closure_freshpayments_list",
    upgrades:      "/closure_upgradecourse_list",
};

const SECTION_LABEL: Record<string, string> = {
    enrollments:   "Enrollments",
    revenue:       "Revenue",
    installments:  "Installments",
    freshpayments: "Fresh Payments",
    upgrades:      "Upgrades",
};

const SECTION_COLOR: Record<string, string> = {
    enrollments:   "#405189",
    revenue:       "#0ab39c",
    installments:  "#f7b84b",
    freshpayments: "#299cdb",
    upgrades:      "#f06548",
};

const SECTION_ICON: Record<string, string> = {
    enrollments:   "ri-user-add-line",
    revenue:       "ri-money-rupee-circle-line",
    installments:  "ri-secure-payment-line",
    freshpayments: "ri-bank-card-line",
    upgrades:      "ri-arrow-up-circle-line",
};

const SECTIONS = ["enrollments", "revenue", "installments", "freshpayments", "upgrades"] as const;

// ─── Section Tabs ─────────────────────────────────────────────────────────────
const SectionTabs = ({
    active, managerId, fromMonth, toMonth,
}: {
    active: string; managerId: string; fromMonth: string; toMonth: string;
}) => {
    const navigate = useNavigate();
    return (
        <div style={{
            display: "flex", width: "100%",
            borderBottom: "1px solid #e9ebec",
            marginBottom: "25px", background: "transparent",
        }}>
            {SECTIONS.map(sec => {
                const isActive = sec === active;
                return (
                    <button
                        key={sec}
                        onClick={() => navigate(`/all-closure-details/${managerId}/${sec}?from=${fromMonth}&to=${toMonth}`)}
                        style={{
                            display: "flex", alignItems: "center", gap: "8px",
                            padding: "12px 25px", fontSize: "14px", fontWeight: 500,
                            cursor: "pointer", border: "none", background: "none",
                            transition: "all 0.3s ease",
                            color: isActive ? "#0ab39c" : "#878a99",
                            borderBottom: isActive ? "2px solid #0ab39c" : "2px solid transparent",
                            marginBottom: "-1px", outline: "none",
                        }}
                    >
                        <i className={SECTION_ICON[sec]} style={{ fontSize: "16px" }} />
                        {SECTION_LABEL[sec]}
                    </button>
                );
            })}
        </div>
    );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const AllClosureDetailPage = () => {
    const { managerId = "", section = "enrollments" } = useParams<{
        managerId: string;
        section: string;
    }>();

    const navigate = useNavigate();
    const searchParams = new URLSearchParams(window.location.search);
    const [fromMonth, setFromMonth] = useState(searchParams.get("from") || thisMonth);
    const [toMonth,   setToMonth]   = useState(searchParams.get("to")   || nextMonth);

    const [records,     setRecords]     = useState<any[]>([]);
    const [loading,     setLoading]     = useState(false);
    const [totalCount,  setTotalCount]  = useState<number | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage,     setPerPage]     = useState(20);
    const [lastPage,    setLastPage]    = useState(1);
    const [pageFrom,    setPageFrom]    = useState(0);
    const [pageTo,      setPageTo]      = useState(0);

    const sectionLabel = SECTION_LABEL[section] || section;
    const sectionColor = SECTION_COLOR[section] || "#405189";
    const apiEndpoint  = SECTION_API[section] || null;

    document.title = `All Courses — ${sectionLabel} | IIMT Admin`;

    const fetchRecords = useCallback(async () => {
        if (!apiEndpoint) { toast.error("Unknown section."); return; }
        if (!fromMonth || !toMonth) { toast.error("Please select both months."); return; }
        setLoading(true);
        setRecords([]);
        try {
            const response: any = await apiClient.get(apiEndpoint, {
                ManagerId: managerId,
                FromMonth: fromMonth,
                ToMonth:   toMonth,
                page:      currentPage,
            });
            const data = response?.data;
            const paginated = data?.results;
            if (paginated?.data) {
                setRecords(paginated.data);
                setTotalCount(data?.total_rows ?? paginated.total ?? paginated.data.length);
                setPerPage(paginated.per_page || 20);
                setLastPage(paginated.last_page || 1);
                setPageFrom(paginated.from || 0);
                setPageTo(paginated.to || 0);
            } else {
                const rows: any[] = data?.records || data?.data || data?.list || (Array.isArray(data) ? data : []);
                setRecords(Array.isArray(rows) ? rows : []);
                setTotalCount(data?.total_rows ?? data?.total ?? rows.length);
            }
        } catch {
            toast.error("Failed to load records.");
        } finally {
            setLoading(false);
        }
    }, [apiEndpoint, managerId, fromMonth, toMonth, currentPage]);

    useEffect(() => { setCurrentPage(1); }, [section]);
    useEffect(() => { fetchRecords(); }, [fetchRecords]);

    return (
        <React.Fragment>
            <ToastContainer closeButton={false} limit={1} />
            <div className="page-content">
                <Container fluid>
                    <BreadCrumb
                        title={`All Courses — ${sectionLabel}${totalCount !== null ? ` (${totalCount})` : ""}`}
                        pageTitle="Closure Reports"
                    />

                    <SectionTabs
                        active={section}
                        managerId={managerId}
                        fromMonth={fromMonth}
                        toMonth={toMonth}
                    />

                    <div style={{
                        background: "#fff", borderRadius: 14,
                        border: "1px solid #eef0f4",
                        boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
                        overflow: "hidden",
                    }}>
                        {/* Card header */}
                        <div style={{
                            padding: "12px 18px", borderBottom: "1px solid #eef0f4",
                            display: "flex", alignItems: "center", gap: 8,
                            background: `linear-gradient(90deg, ${sectionColor}10, transparent)`,
                        }}>
                            <i className={SECTION_ICON[section]} style={{ color: sectionColor, fontSize: 16 }} />
                            <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1f36" }}>{sectionLabel}</span>
                            {totalCount !== null && !loading && (
                                <span style={{
                                    marginLeft: 4, background: sectionColor, color: "#fff",
                                    fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 20,
                                }}>{totalCount}</span>
                            )}
                            <span style={{
                                marginLeft: "auto", fontSize: 11, color: "#8a94a6", fontWeight: 500,
                            }}>
                                <i className="ri-calendar-event-line" style={{ marginRight: 4 }} />
                                {monthLabel(fromMonth)} – {monthLabel(toMonth)}
                            </span>
                        </div>

                        <div style={{ padding: "16px" }}>
                            <TableContainer
                                historyKey={`all-closure-detail-${section}`}
                                columns={(() => {
                                    const commonCols = [
                                        {
                                            header: "Candidate",
                                            accessorKey: "FirstName",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const d = row.original;
                                                return (
                                                    <div className="d-flex flex-column">
                                                        <h5 className="fs-13 mb-0">
                                                            <CandidateName candidateId={d.CandidateId} candidateName={`${d.FirstName} ${d.LastName}`} />
                                                        </h5>
                                                        <small className="text-muted">{d.Email ?? ""}</small>
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Course Title",
                                            accessorKey: "CourseTitle",
                                            enableColumnFilter: false,
                                            cell: (c: any) => <span>{c.getValue() ?? "—"}</span>
                                        },
                                        {
                                            header: "Payment Date",
                                            accessorKey: "PaymentDate",
                                            enableColumnFilter: false,
                                            cell: (c: any) => <span>{formatDMY(c.getValue() ?? "—")}</span>
                                        },
                                        {
                                            header: "Claimed By",
                                            accessorKey: "ClaimedByUser",
                                            enableColumnFilter: false,
                                            cell: (c: any) => <span>{c.getValue() ?? "—"}</span>
                                        },
                                        {
                                            header: "Payment Mode",
                                            accessorKey: "PaymentMode",
                                            enableColumnFilter: false,
                                            cell: (c: any) => <span>{c.getValue() ?? "—"}</span>
                                        },
                                        {
                                            header: "Actual Fees Paid",
                                            accessorKey: "ActualFeesPaid",
                                            enableColumnFilter: false,
                                            cell: (c: any) => <span>₹{c.getValue() ?? "—"}</span>
                                        },
                                    ];

                                    if (section === "upgrades") return [
                                        {
                                            header: "Candidate",
                                            accessorKey: "FirstName",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const d = row.original;
                                                const enrollCount = (d.all_enroll || []).length;
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                                        <CandidateName candidateId={d.CandidateId} candidateName={`${d.FirstName} ${d.LastName}`.trim()} />
                                                        {enrollCount > 1 && (
                                                            <span style={{
                                                                fontSize: 10, color: "#fff", background: "#405189",
                                                                borderRadius: 20, padding: "1px 8px", fontWeight: 700, width: "fit-content",
                                                            }}>{enrollCount} courses</span>
                                                        )}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Enroll ID",
                                            accessorKey: "all_enroll",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => (
                                                            <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", display: "flex", alignItems: "center" }}>
                                                                <span style={{ background: "#405189", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>#{e.EnrollmentId}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Course",
                                            accessorKey: "CourseTitle",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => (
                                                            <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", fontSize: 12, color: "#1a1f36", fontWeight: 500, minHeight: 36, display: "flex", alignItems: "center" }}>
                                                                {e.CourseTitle ?? "—"}
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Total Fees",
                                            accessorKey: "TotalFees",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => (
                                                            <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", fontSize: 12, color: "#374151", fontWeight: 500, textAlign: "right", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                                                                ₹{Number(e.TotalFees || 0).toLocaleString("en-IN")}
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Paid",
                                            accessorKey: "FeesPaid",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => (
                                                            <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", fontSize: 12, color: "#0ab39c", fontWeight: 600, textAlign: "right", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                                                                ₹{Number(e.FeesPaid || 0).toLocaleString("en-IN")}
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Remaining",
                                            accessorKey: "FeesRemaining",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => {
                                                            const amount = Number(e.FeesRemaining || 0);
                                                            return (
                                                                <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                                                                    {amount < 0 ? (
                                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#0ab39c18", border: "1px solid #0ab39c40", color: "#ff9933", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>
                                                                            <i className="ri-arrow-up-circle-fill" style={{ fontSize: 12 }} />OVERPAID ₹{Math.abs(amount).toLocaleString("en-IN")}
                                                                        </span>
                                                                    ) : amount === 0 ? (
                                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#0ab39c18", border: "1px solid #0ab39c40", color: "#0ab39c", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>
                                                                            <i className="ri-checkbox-circle-fill" style={{ fontSize: 12 }} />PAID FULL
                                                                        </span>
                                                                    ) : (
                                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f0654818", border: "1px solid #f0654840", color: "#f06548", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>
                                                                            <i className="ri-error-warning-fill" style={{ fontSize: 12 }} />₹{amount.toLocaleString("en-IN")} DUE
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                );
                                            }
                                        },
                                        {
                                            header: "Scholarship",
                                            accessorKey: "ScholarshipAmount",
                                            enableColumnFilter: false,
                                            cell: ({ row }: any) => {
                                                const enrollments: any[] = row.original.all_enroll || [];
                                                return (
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        {enrollments.map((e: any) => (
                                                            <div key={e.EnrollmentId} style={{ padding: "8px 4px", borderBottom: "1px solid #f0f2f5", fontSize: 12, fontWeight: 600, color: e.ScholarshipAmount > 0 ? "#f7b84b" : "#d1d5db", textAlign: "right", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                                                                {e.ScholarshipAmount > 0 ? `₹${Number(e.ScholarshipAmount).toLocaleString("en-IN")}` : "—"}
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            }
                                        },
                                    ];

                                    return commonCols;
                                })()}
                                data={records || []}
                                customPageSize={perPage}
                                divClass="table-responsive table-card mb-3"
                                tableClass="align-middle table-nowrap mb-0"
                                theadClass="table-light text-muted"
                                pageCount={lastPage}
                                currentPage={currentPage}
                                onPageChange={(page: number) => setCurrentPage(page)}
                                total={totalCount ?? 0}
                                from={pageFrom}
                                to={pageTo}
                                loading={loading}
                            />
                        </div>
                    </div>
                </Container>
            </div>
        </React.Fragment>
    );
};

export default AllClosureDetailPage;