// "use client";

// import { useEffect, useState, useCallback } from "react";
// import { useForm } from "react-hook-form";
// import { yupResolver } from "@hookform/resolvers/yup";
// import * as yup from "yup";
// import { toast, Toaster } from "sonner";
// import {
//   Save,
//   RotateCcw,
//   Building2,
//   MapPin,
//   Clock,
//   Phone,
//   FileText,
//   AlertCircle,
// } from "lucide-react";

// import { api } from "src/api/axios-instance";
// import styles from "./thiet-lap.module.css";

// // ── Yup Validation Schema ────────────────────────────────────────────
// const settingsSchema = yup.object({
//   TEN_SPA: yup
//     .string()
//     .required("Tên Spa không được để trống")
//     .max(255, "Tên Spa không được vượt quá 255 ký tự"),
//   DIA_CHI: yup
//     .string()
//     .required("Địa chỉ không được để trống")
//     .max(500, "Địa chỉ không được vượt quá 500 ký tự"),
//   GIO_MO_CUA: yup
//     .string()
//     .required("Giờ mở cửa là bắt buộc")
//     .matches(
//       /^([01]\d|2[0-3]):([0-5]\d)$/,
//       "Giờ mở cửa phải theo định dạng HH:mm (VD: 08:00)"
//     ),
//   GIO_DONG_CUA: yup
//     .string()
//     .required("Giờ đóng cửa là bắt buộc")
//     .matches(
//       /^([01]\d|2[0-3]):([0-5]\d)$/,
//       "Giờ đóng cửa phải theo định dạng HH:mm (VD: 21:00)"
//     ),
//   HOTLINE: yup
//     .string()
//     .required("Hotline là bắt buộc")
//     .matches(
//       /^[0-9+\-\s]{8,20}$/,
//       "Hotline phải là số điện thoại hợp lệ (8-20 ký tự)"
//     ),
//   CHINH_SACH_HUY_LICH: yup.string().nullable().default(""),
// });

// type SettingsFormValues = yup.InferType<typeof settingsSchema>;

// // ── Skeleton Loading Component ───────────────────────────────────────
// function LoadingSkeleton() {
//   return (
//     <div className={styles.container}>
//       {/* Skeleton Header */}
//       <div className={styles.header}>
//         <div
//           className={`${styles.skeleton} ${styles.skeletonText}`}
//           style={{ width: "40%", height: "1.75rem", background: "rgba(255,255,255,0.2)" }}
//         />
//         <div
//           className={`${styles.skeleton} ${styles.skeletonText}`}
//           style={{ width: "65%", height: "1rem", marginTop: "0.5rem", background: "rgba(255,255,255,0.15)" }}
//         />
//       </div>

//       {/* Skeleton Card */}
//       <div className={styles.card}>
//         <div className={styles.cardBody}>
//           {[...Array(3)].map((_, i) => (
//             <div key={i}>
//               <div className={`${styles.skeleton} ${styles.skeletonText}`} />
//               <div className={`${styles.skeleton} ${styles.skeletonInput}`} />
//             </div>
//           ))}
//           <div className={`${styles.skeleton} ${styles.skeletonTextarea}`} />
//         </div>
//       </div>
//     </div>
//   );
// }

// // ── Main Page Component ──────────────────────────────────────────────
// export default function ThietLapPage() {
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [fetchError, setFetchError] = useState<string | null>(null);

//   const {
//     register,
//     handleSubmit,
//     reset,
//     formState: { errors, isDirty },
//   } = useForm<SettingsFormValues>({
//     resolver: yupResolver(settingsSchema),
//     defaultValues: {
//       TEN_SPA: "",
//       DIA_CHI: "",
//       GIO_MO_CUA: "",
//       GIO_DONG_CUA: "",
//       HOTLINE: "",
//       CHINH_SACH_HUY_LICH: "",
//     },
//   });

//   // ── Fetch settings ───────────────────────────────────────────────
//   const fetchSettings = useCallback(async () => {
//     try {
//       setIsLoading(true);
//       setFetchError(null);

//       const token = localStorage.getItem("token");
//       const response = await api.get("/thiet-lap", {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       const data = response.data?.data;

//       if (data) {
//         reset({
//           TEN_SPA: data.TEN_SPA || "",
//           DIA_CHI: data.DIA_CHI || "",
//           GIO_MO_CUA: data.GIO_MO_CUA || "",
//           GIO_DONG_CUA: data.GIO_DONG_CUA || "",
//           HOTLINE: data.HOTLINE || "",
//           CHINH_SACH_HUY_LICH: data.CHINH_SACH_HUY_LICH || "",
//         });
//       }
//     } catch (err: unknown) {
//       console.error("Lỗi tải cài đặt:", err);
//       const errorMsg =
//         err instanceof Error ? err.message : "Không thể tải cài đặt Spa";
//       setFetchError(errorMsg);
//       toast.error("Lỗi tải dữ liệu", { description: errorMsg });
//     } finally {
//       setIsLoading(false);
//     }
//   }, [reset]);

//   useEffect(() => {
//     fetchSettings();
//   }, [fetchSettings]);

//   // ── Submit handler ───────────────────────────────────────────────
//   const onSubmit = async (formData: SettingsFormValues) => {
//     try {
//       setIsSaving(true);
//       const token = localStorage.getItem("token");

//       await api.put("/thiet-lap", formData, {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       toast.success("Cập nhật thành công!", {
//         description: "Các cài đặt Spa đã được lưu.",
//       });

//       // Reset form dirty state (nhưng giữ values hiện tại)
//       reset(formData);
//     } catch (err: unknown) {
//       console.error("Lỗi cập nhật:", err);

//       let errorMsg = "Không thể cập nhật cài đặt";
//       if (
//         typeof err === "object" &&
//         err !== null &&
//         "response" in err
//       ) {
//         const axiosErr = err as { response?: { data?: { message?: string; details?: string[] } } };
//         const details = axiosErr.response?.data?.details;
//         errorMsg = details?.join(", ") || axiosErr.response?.data?.message || errorMsg;
//       }

//       toast.error("Lỗi cập nhật", { description: errorMsg });
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   // ── Loading state ────────────────────────────────────────────────
//   if (isLoading) {
//     return <LoadingSkeleton />;
//   }

//   return (
//     <div className={styles["kh-page"]}>
//       <Toaster position="top-right" richColors closeButton />
//       <div className={styles["kh-flat"]}>
//         <div className={styles["kh-header"]}>
//           <h1 className={styles["kh-title"]}>Thiết lập chung</h1>
//         </div>

//         <div className={styles["kh-section"]}>
//           <h2 className={styles["kh-subtitle"]}>Quản lý thông tin cơ bản, giờ hoạt động và chính sách của Spa</h2>
//           {fetchError && (
//             <div className={styles["kh-alert"]}>
//               <AlertCircle size={20} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
//               {fetchError}
//             </div>
//           )}

//           <form className={styles["kh-form"]} onSubmit={handleSubmit(onSubmit)} noValidate>
//             <div className={styles["kh-section-block"]}>
//               <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
//                 <Building2 size={18} /> Thông tin cơ bản
//               </h3>
//               <div className={styles["kh-grid"]} style={{ marginTop: 12 }}>
//                 <div className={styles["kh-field"]}>
//                   <label htmlFor="TEN_SPA">
//                     Tên Spa <span style={{ color: 'red' }}>*</span>
//                   </label>
//                   <input
//                     id="TEN_SPA"
//                     type="text"
//                     className={styles["kh-input"]}
//                     placeholder="VD: SpaNew Beauty & Wellness"
//                     {...register("TEN_SPA")}
//                   />
//                   {errors.TEN_SPA && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.TEN_SPA.message}
//                     </span>
//                   )}
//                 </div>

//                 <div className={styles["kh-field"]}>
//                   <label htmlFor="HOTLINE">
//                     Hotline <span style={{ color: 'red' }}>*</span>
//                   </label>
//                   <input
//                     id="HOTLINE"
//                     type="text"
//                     className={styles["kh-input"]}
//                     placeholder="VD: 0901234567"
//                     {...register("HOTLINE")}
//                   />
//                   {errors.HOTLINE && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.HOTLINE.message}
//                     </span>
//                   )}
//                 </div>

//                 <div className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}>
//                   <label htmlFor="DIA_CHI">
//                     Địa chỉ <span style={{ color: 'red' }}>*</span>
//                   </label>
//                   <input
//                     id="DIA_CHI"
//                     type="text"
//                     className={styles["kh-input"]}
//                     placeholder="VD: 123 Nguyễn Huệ, Quận 1, TP.HCM"
//                     {...register("DIA_CHI")}
//                   />
//                   {errors.DIA_CHI && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.DIA_CHI.message}
//                     </span>
//                   )}
//                 </div>
//               </div>
//             </div>

//             <hr style={{ margin: '24px 0', borderColor: '#eaecf0', borderStyle: 'solid', borderWidth: '1px 0 0 0' }} />

//             <div className={styles["kh-section-block"]}>
//               <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
//                 <Clock size={18} /> Giờ hoạt động
//               </h3>
//               <div className={styles["kh-grid"]} style={{ marginTop: 12, gridTemplateColumns: '1fr 1fr' }}>
//                 <div className={styles["kh-field"]}>
//                   <label htmlFor="GIO_MO_CUA">
//                     Giờ mở cửa <span style={{ color: 'red' }}>*</span>
//                   </label>
//                   <input
//                     id="GIO_MO_CUA"
//                     type="time"
//                     className={styles["kh-input"]}
//                     {...register("GIO_MO_CUA")}
//                   />
//                   {errors.GIO_MO_CUA && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.GIO_MO_CUA.message}
//                     </span>
//                   )}
//                 </div>

//                 <div className={styles["kh-field"]}>
//                   <label htmlFor="GIO_DONG_CUA">
//                     Giờ đóng cửa <span style={{ color: 'red' }}>*</span>
//                   </label>
//                   <input
//                     id="GIO_DONG_CUA"
//                     type="time"
//                     className={styles["kh-input"]}
//                     {...register("GIO_DONG_CUA")}
//                   />
//                   {errors.GIO_DONG_CUA && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.GIO_DONG_CUA.message}
//                     </span>
//                   )}
//                 </div>
//               </div>
//             </div>

//             <hr style={{ margin: '24px 0', borderColor: '#eaecf0', borderStyle: 'solid', borderWidth: '1px 0 0 0' }} />

//             <div className={styles["kh-section-block"]}>
//               <h3 style={{ fontSize: 16, fontWeight: 800, marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
//                 <FileText size={18} /> Chính sách hủy lịch
//               </h3>
//               <div className={styles["kh-grid"]} style={{ marginTop: 12 }}>
//                 <div className={`${styles["kh-field"]} ${styles["kh-field--full"]}`}>
//                   <label htmlFor="CHINH_SACH_HUY_LICH">
//                     Nội dung chính sách
//                   </label>
//                   <textarea
//                     id="CHINH_SACH_HUY_LICH"
//                     className={styles["kh-textarea"]}
//                     placeholder="Nhập nội dung chính sách hủy lịch hẹn..."
//                     {...register("CHINH_SACH_HUY_LICH")}
//                     style={{ minHeight: 180 }}
//                   />
//                   {errors.CHINH_SACH_HUY_LICH && (
//                     <span style={{ color: '#b42318', fontSize: 12 }}>
//                       {errors.CHINH_SACH_HUY_LICH.message}
//                     </span>
//                   )}
//                 </div>
//               </div>
//             </div>

//             <div className={styles["kh-toolbar-right"]} style={{ marginTop: 24, gap: 12 }}>
//               <button
//                 type="button"
//                 className={`${styles["kh-btn"]} ${styles["kh-btn-soft"]}`}
//                 onClick={() => fetchSettings()}
//                 disabled={isSaving}
//               >
//                 <RotateCcw size={16} /> Khôi phục
//               </button>

//               <button
//                 type="submit"
//                 className={`${styles["kh-btn"]} ${styles["kh-btn-primary"]}`}
//                 disabled={isSaving || !isDirty}
//               >
//                 {isSaving ? "Đang lưu..." : <><Save size={16} /> Lưu cài đặt</>}
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }
