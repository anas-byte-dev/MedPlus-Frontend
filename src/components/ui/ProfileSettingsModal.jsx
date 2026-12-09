import React, { useState, useEffect } from 'react';
import { CheckCircle2, UserCog } from 'lucide-react';
import API, { invalidateDoctorBootstrapCache } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal } from './Modal';
import { ErrorBanner } from './StateDisplay';
import { LocationCascadeSelect } from './LocationCascadeSelect';
import { PhotoUploadField } from './PhotoUploadField';

export const ProfileSettingsModal = ({ open, onClose, onSaved }) => {
  const { user, isDoctor, isHospital, isAdmin, updateUserLocal } = useAuth();
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    avatarUrl: '',
    hospital: '',
    medicalLicense: '',
    departmentName: '',
    specialty: '',
    qualifications: '',
    designation: '',
    country: 'India',
    state: '',
    city: '',
    address: '',
    experienceYears: '',
    consultationFee: '',
    availableDays: '',
    availableTimeSlots: '',
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccess(null);
    setLoadingProfile(true);
    API.get('/api/auth/profile')
      .then((res) => {
        const u = res.data?.user || user || {};
        const d = res.data?.doctor || {};
        setForm({
          fullName: u.fullName || '',
          phone: u.phone || '',
          avatarUrl: d.imageUrl || u.avatarUrl || '',
          hospital: d.hospital || u.hospital || '',
          medicalLicense: u.medicalLicense || '',
          departmentName: u.departmentName || '',
          specialty: d.specialty || u.departmentName || '',
          qualifications: d.qualifications || '',
          designation: d.designation || '',
          country: d.country || 'India',
          state: d.state || '',
          city: d.city || '',
          address: d.address || '',
          experienceYears: d.experienceYears ?? '',
          consultationFee: d.consultationFee ?? '',
          availableDays: d.availableDays || '',
          availableTimeSlots: d.availableTimeSlots || '',
        });
      })
      .catch(() => {
        setForm((prev) => ({
          ...prev,
          fullName: user?.fullName || '',
          phone: user?.phone || '',
          avatarUrl: user?.avatarUrl || '',
          hospital: user?.hospital || '',
          medicalLicense: user?.medicalLicense || '',
          departmentName: user?.departmentName || '',
        }));
      })
      .finally(() => setLoadingProfile(false));
  }, [open, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        avatarUrl: form.avatarUrl || '',
        hospital: form.hospital,
        medicalLicense: form.medicalLicense,
        departmentName: form.departmentName,
        ...(isDoctor
          ? {
              specialty: form.specialty,
              qualifications: form.qualifications,
              designation: form.designation,
              country: form.country,
              state: form.state,
              city: form.city,
              address: form.address,
              experienceYears: form.experienceYears !== '' ? Number(form.experienceYears) : null,
              consultationFee: form.consultationFee !== '' ? Number(form.consultationFee) : null,
              availableDays: form.availableDays,
              availableTimeSlots: form.availableTimeSlots,
            }
          : {}),
      };
      const res = await API.patch('/api/auth/profile', payload);
      if (res.data?.user) {
        updateUserLocal(res.data.user);
      }
      if (isDoctor || isHospital) {
        invalidateDoctorBootstrapCache();
      }
      setSuccess('Details updated successfully.');
      onSaved?.(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="Edit Account & Clinical Details"
      subtitle={isDoctor ? 'Physician Directory & OPD Schedule' : isHospital ? 'Hospital Facility Profile' : 'Account Details'}
      maxWidth={620}
    >
      {loadingProfile ? (
        <div className="skeleton-shimmer" style={{ height: 180, borderRadius: 'var(--radius-md)' }} />
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && <ErrorBanner message={error} />}
          {success && (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--success-light)',
                border: '1px solid var(--success)',
                color: 'var(--success)',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CheckCircle2 size={15} />
              <span>{success}</span>
            </div>
          )}

          <PhotoUploadField
            value={form.avatarUrl}
            onChange={(nextUrl) => setForm((p) => ({ ...p, avatarUrl: nextUrl }))}
            name={form.fullName || user?.fullName}
            label={
              isDoctor
                ? 'Doctor Profile Photo'
                : isHospital
                ? 'Hospital / Facility Photo (optional)'
                : isAdmin
                ? 'Administrator Profile Photo'
                : 'Profile Photo (optional)'
            }
          />

          <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label htmlFor="prof-name" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                Full Name *
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="prof-phone" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                Mobile Phone
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          {(isDoctor || isHospital) && (
            <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label htmlFor="prof-hosp" style={{ fontSize: 12, fontWeight: 700 }}>
                    Hospital / Clinic Name
                  </label>
                  {isDoctor && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, hospital: `Independent Clinic (${p.city || 'OPD'})` }))}
                      style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Detach / Switch to Independent
                    </button>
                  )}
                </div>
                <input
                  id="prof-hosp"
                  type="text"
                  value={form.hospital}
                  onChange={(e) => setForm((p) => ({ ...p, hospital: e.target.value }))}
                />
              </div>

              <div>
                <label htmlFor="prof-lic" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                  License / Registration No.
                </label>
                <input
                  id="prof-lic"
                  type="text"
                  value={form.medicalLicense}
                  onChange={(e) => setForm((p) => ({ ...p, medicalLicense: e.target.value }))}
                />
              </div>
            </div>
          )}

          {isDoctor && (
            <>
              <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label htmlFor="prof-spec" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    Medical Specialty
                  </label>
                  <input
                    id="prof-spec"
                    type="text"
                    value={form.specialty}
                    onChange={(e) => setForm((p) => ({ ...p, specialty: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="prof-qual" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    Qualifications
                  </label>
                  <input
                    id="prof-qual"
                    type="text"
                    value={form.qualifications}
                    onChange={(e) => setForm((p) => ({ ...p, qualifications: e.target.value }))}
                  />
                </div>
              </div>

              <LocationCascadeSelect
                country={form.country}
                state={form.state}
                city={form.city}
                required={false}
                onChange={({ country, state, city }) => setForm((p) => ({ ...p, country, state, city }))}
              />

              <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label htmlFor="prof-exp" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    Experience (Yrs)
                  </label>
                  <input
                    id="prof-exp"
                    type="number"
                    min="0"
                    value={form.experienceYears}
                    onChange={(e) => setForm((p) => ({ ...p, experienceYears: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="prof-fee" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    OPD Fee (₹)
                  </label>
                  <input
                    id="prof-fee"
                    type="number"
                    min="0"
                    value={form.consultationFee}
                    onChange={(e) => setForm((p) => ({ ...p, consultationFee: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-form-grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label htmlFor="prof-days" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    OPD Days
                  </label>
                  <input
                    id="prof-days"
                    type="text"
                    placeholder="Mon - Sat"
                    value={form.availableDays}
                    onChange={(e) => setForm((p) => ({ ...p, availableDays: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="prof-slots" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    OPD Time Slots
                  </label>
                  <input
                    id="prof-slots"
                    type="text"
                    placeholder="10:00 AM - 02:00 PM"
                    value={form.availableTimeSlots}
                    onChange={(e) => setForm((p) => ({ ...p, availableTimeSlots: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prof-addr" style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>
                  Clinic / OPD Address
                </label>
                <input
                  id="prof-addr"
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
              Close
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              <UserCog size={14} />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
