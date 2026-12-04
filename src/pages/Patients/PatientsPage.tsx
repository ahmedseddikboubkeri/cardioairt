import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  ChevronRight,
  HeartPulse,
  Plus,
  RotateCcw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Select } from '@/components/ui/Input';
import { useAppStore } from '@/store/useAppStore';
import type { BiologicalSex, ClinicalRiskLevel, Patient } from '@/types';
import { cn } from '@/utils/cn';
import { formatShortDate, maskMrn, maskPatientName } from '@/utils/formatters';

type RiskFilter = 'all' | ClinicalRiskLevel;
type SortField = 'lastRecording' | 'name' | 'heartRate' | 'age';
type SortDirection = 'asc' | 'desc';

interface AddPatientFormState {
  fullName: string;
  age: string;
  sex: BiologicalSex;
  dateOfBirth: string;
  department: string;
  attendingPhysician: string;
  primaryDiagnosis: string;
  riskLevel: ClinicalRiskLevel;
  allergiesText: string;
}

const DEFAULT_DEPARTMENTS = [
  'Cardiology Telemetry',
  'Coronary Care Unit',
  'Chest Pain Observation',
  'Electrophysiology Clinic',
  'Outpatient Preventive Cardiology',
];

const INITIAL_FORM_STATE: AddPatientFormState = {
  fullName: '',
  age: '',
  sex: 'Female',
  dateOfBirth: '',
  department: 'Cardiology Telemetry',
  attendingPhysician: 'Dr. Marcus Hale',
  primaryDiagnosis: '',
  riskLevel: 'normal',
  allergiesText: '',
};

type FormErrors = Partial<Record<keyof AddPatientFormState, string>>;

export function PatientsPage() {
  const navigate = useNavigate();
  const patients = useAppStore((s) => s.patients);
  const settings = useAppStore((s) => s.settings);
  const addPatient = useAppStore((s) => s.addPatient);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [riskFilter, setRiskFilter] = React.useState<RiskFilter>('all');
  const [departmentFilter, setDepartmentFilter] = React.useState<string>('all');
  const [sortField, setSortField] = React.useState<SortField>('lastRecording');
  const [sortDirection, setSortDirection] = React.useState<SortDirection>('desc');

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<AddPatientFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = React.useState<FormErrors>({});

  const departments = React.useMemo(() => {
    const set = new Set<string>(DEFAULT_DEPARTMENTS);
    for (const p of patients) {
      if (p.department) set.add(p.department);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [patients]);

  const filteredAndSortedPatients = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = patients.filter((p) => {
      if (riskFilter !== 'all' && p.riskLevel !== riskFilter) return false;
      if (departmentFilter !== 'all' && p.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        p.primaryDiagnosis.toLowerCase().includes(q) ||
        p.attendingPhysician.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.fullName.localeCompare(b.fullName);
          break;
        case 'heartRate':
          cmp = a.vitals.heartRateBpm - b.vitals.heartRateBpm;
          break;
        case 'age':
          cmp = a.age - b.age;
          break;
        case 'lastRecording':
          cmp =
            new Date(a.lastRecordingDate).getTime() -
            new Date(b.lastRecordingDate).getTime();
          break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [patients, searchQuery, riskFilter, departmentFilter, sortField, sortDirection]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || riskFilter !== 'all' || departmentFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setRiskFilter('all');
    setDepartmentFilter('all');
  };

  const handleOpenDialog = () => {
    setForm(INITIAL_FORM_STATE);
    setErrors({});
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setErrors({});
  };

  const updateField = <K extends keyof AddPatientFormState>(
    key: K,
    value: AddPatientFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};
    const parsedAge = Number(form.age);

    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter a synthetic patient name (at least 2 characters).';
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      nextErrors.age = 'Age must be a whole number between 1 and 120.';
    }
    if (!form.dateOfBirth) {
      nextErrors.dateOfBirth = 'Date of birth is required.';
    }
    if (!form.department.trim()) {
      nextErrors.department = 'Department is required.';
    }
    if (!form.attendingPhysician.trim()) {
      nextErrors.attendingPhysician = 'Attending physician is required.';
    }
    if (form.primaryDiagnosis.trim().length < 3) {
      nextErrors.primaryDiagnosis = 'Enter a primary diagnosis or reason for monitoring.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const allergies = form.allergiesText
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    addPatient({
      fullName: form.fullName.trim(),
      age: Number(form.age),
      sex: form.sex,
      dateOfBirth: form.dateOfBirth,
      department: form.department.trim(),
      attendingPhysician: form.attendingPhysician.trim(),
      primaryDiagnosis: form.primaryDiagnosis.trim(),
      riskLevel: form.riskLevel,
      allergies: allergies.length > 0 ? allergies : ['None Known'],
    });

    setDialogOpen(false);
    setForm(INITIAL_FORM_STATE);
    setErrors({});
  };

  const handleRowNavigate = (patient: Patient) => {
    navigate(`/patients/${encodeURIComponent(patient.id)}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <DemoBanner compact />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
                Patient Cohort
              </h1>
              <Badge variant="primary" className="tabular-nums">
                <Users className="h-3 w-3" aria-hidden="true" />
                <span>{patients.length} Synthetic Patients</span>
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Browse demo cardiology patients, filter by simulated risk triage, or enroll a new local profile.
            </p>
          </div>

          <Button variant="primary" size="md" onClick={handleOpenDialog}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Patient</span>
          </Button>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, MRN, or diagnosis..."
                aria-label="Search patients by name, MRN, or diagnosis"
                className="pl-9"
              />
            </div>

            {/* Risk Filter */}
            <div className="md:col-span-2">
              <Select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as RiskFilter)}
                aria-label="Filter by risk level"
              >
                <option value="all">All Risk Levels</option>
                <option value="normal">Normal</option>
                <option value="warning">Warning</option>
                <option value="abnormal">Abnormal</option>
              </Select>
            </div>

            {/* Department Filter */}
            <div className="md:col-span-3">
              <Select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter by department"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </div>

            {/* Sort Field & Direction */}
            <div className="flex items-center gap-2 md:col-span-3">
              <Select
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
                aria-label="Sort patients by"
                className="flex-1"
              >
                <option value="lastRecording">Sort: Last Recording</option>
                <option value="name">Sort: Name</option>
                <option value="heartRate">Sort: Heart Rate</option>
                <option value="age">Sort: Age</option>
              </Select>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                aria-label={`Sort direction: ${sortDirection === 'asc' ? 'Ascending' : 'Descending'}`}
                title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
              >
                <ArrowDownUp className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="tabular-nums">
              Showing <strong className="text-[var(--text-main)]">{filteredAndSortedPatients.length}</strong> of{' '}
              <strong className="text-[var(--text-main)]">{patients.length}</strong> synthetic patients
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Clear filters</span>
              </button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Empty State or Responsive Table + Mobile Cards */}
      {filteredAndSortedPatients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Users className="h-10 w-10 text-[var(--text-secondary)]" />
            <h2 className="mt-3 text-base font-semibold text-[var(--text-main)]">
              No matching patients found
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
              Adjust your search terms or reset the risk and department filters to view the full synthetic cohort.
            </p>
            {hasActiveFilters ? (
              <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                    <th className="py-3 pr-4 pl-5">Patient &amp; MRN</th>
                    <th className="px-4 py-3">Demographics</th>
                    <th className="px-4 py-3">Department &amp; Physician</th>
                    <th className="px-4 py-3">Primary Diagnosis</th>
                    <th className="px-4 py-3 text-right">Heart Rate</th>
                    <th className="px-4 py-3">Risk Level</th>
                    <th className="px-4 py-3">Last Recording</th>
                    <th className="py-3 pr-5 pl-4 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredAndSortedPatients.map((patient) => (
                    <tr
                      key={patient.id}
                      onClick={() => handleRowNavigate(patient)}
                      className="group cursor-pointer transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                    >
                      <td className="py-3.5 pr-4 pl-5">
                        <Link
                          to={`/patients/${encodeURIComponent(patient.id)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-[var(--text-main)] group-hover:text-[var(--color-primary)]"
                        >
                          {maskPatientName(patient.fullName, settings.privacyMode)}
                        </Link>
                        <div className="font-mono-clinical text-xs text-[var(--text-secondary)]">
                          {maskMrn(patient.mrn, settings.privacyMode)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-main)] tabular-nums">
                        <div>
                          {patient.age} yrs · {patient.sex}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          DOB {formatShortDate(patient.dateOfBirth)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-medium text-[var(--text-main)]">{patient.department}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {patient.attendingPhysician}
                        </div>
                      </td>
                      <td className="max-w-[220px] px-4 py-3.5 text-xs text-[var(--text-main)]">
                        <span className="line-clamp-2">{patient.primaryDiagnosis}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 font-mono-clinical text-sm font-semibold tabular-nums',
                            patient.vitals.heartRateBpm >= 130
                              ? 'text-[#DC2626]'
                              : patient.vitals.heartRateBpm >= 100
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[var(--text-main)]'
                          )}
                        >
                          <HeartPulse className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                          {patient.vitals.heartRateBpm}
                        </span>
                        <span className="ml-1 text-[11px] text-[var(--text-secondary)]">bpm</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <RiskBadge level={patient.riskLevel} />
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap text-[var(--text-secondary)] tabular-nums">
                        <div>{formatShortDate(patient.lastRecordingDate)}</div>
                        <div className="text-[11px]">
                          {patient.totalRecordings} {patient.totalRecordings === 1 ? 'strip' : 'strips'}
                        </div>
                      </td>
                      <td className="py-3.5 pr-5 pl-4 text-right">
                        <Link
                          to={`/patients/${encodeURIComponent(patient.id)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-subtle)] dark:hover:bg-blue-950/40"
                        >
                          <span>View</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Card Fallback */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredAndSortedPatients.map((patient) => (
              <Link
                key={patient.id}
                to={`/patients/${encodeURIComponent(patient.id)}`}
                className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs transition-colors hover:border-[var(--color-primary)]/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-main)]">
                      {maskPatientName(patient.fullName, settings.privacyMode)}
                    </h2>
                    <p className="font-mono-clinical text-xs text-[var(--text-secondary)]">
                      {maskMrn(patient.mrn, settings.privacyMode)} · {patient.age}y {patient.sex}
                    </p>
                  </div>
                  <RiskBadge level={patient.riskLevel} />
                </div>

                <p className="mt-2.5 text-xs font-medium text-[var(--text-main)]">
                  {patient.primaryDiagnosis}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {patient.department} · {patient.attendingPhysician}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                  <span className="font-mono-clinical font-semibold text-[var(--text-main)] tabular-nums">
                    HR {patient.vitals.heartRateBpm} bpm
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Last: {formatShortDate(patient.lastRecordingDate)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {/* Add Patient Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        title="Add Synthetic Patient (Demo)"
        description="Creates a local demo patient record in browser storage. Do not enter real PHI."
        className="max-w-xl max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="patient-fullName"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Full Name (Synthetic) *
              </label>
              <Input
                id="patient-fullName"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="e.g., Julian Mercer"
              />
              {errors.fullName ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="patient-age"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Age *
              </label>
              <Input
                id="patient-age"
                type="number"
                min={1}
                max={120}
                value={form.age}
                onChange={(e) => updateField('age', e.target.value)}
                placeholder="e.g., 62"
              />
              {errors.age ? <p className="mt-1 text-xs text-[#DC2626]">{errors.age}</p> : null}
            </div>

            <div>
              <label
                htmlFor="patient-sex"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Sex *
              </label>
              <Select
                id="patient-sex"
                value={form.sex}
                onChange={(e) => updateField('sex', e.target.value as BiologicalSex)}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </div>

            <div>
              <label
                htmlFor="patient-dob"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Date of Birth *
              </label>
              <Input
                id="patient-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => updateField('dateOfBirth', e.target.value)}
              />
              {errors.dateOfBirth ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.dateOfBirth}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="patient-risk"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Simulated Risk Level *
              </label>
              <Select
                id="patient-risk"
                value={form.riskLevel}
                onChange={(e) => updateField('riskLevel', e.target.value as ClinicalRiskLevel)}
              >
                <option value="normal">Normal</option>
                <option value="warning">Warning</option>
                <option value="abnormal">Abnormal</option>
              </Select>
            </div>

            <div>
              <label
                htmlFor="patient-dept"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Department *
              </label>
              <Select
                id="patient-dept"
                value={form.department}
                onChange={(e) => updateField('department', e.target.value)}
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
              {errors.department ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.department}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="patient-physician"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Attending Physician *
              </label>
              <Input
                id="patient-physician"
                value={form.attendingPhysician}
                onChange={(e) => updateField('attendingPhysician', e.target.value)}
                placeholder="Dr. Marcus Hale"
              />
              {errors.attendingPhysician ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.attendingPhysician}</p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="patient-diagnosis"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Primary Diagnosis / Monitoring Reason *
              </label>
              <Input
                id="patient-diagnosis"
                value={form.primaryDiagnosis}
                onChange={(e) => updateField('primaryDiagnosis', e.target.value)}
                placeholder="e.g., Paroxysmal Supraventricular Tachycardia"
              />
              {errors.primaryDiagnosis ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.primaryDiagnosis}</p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="patient-allergies"
                className="mb-1.5 block text-xs font-medium text-[var(--text-main)]"
              >
                Allergies (comma-separated, optional)
              </label>
              <Input
                id="patient-allergies"
                value={form.allergiesText}
                onChange={(e) => updateField('allergiesText', e.target.value)}
                placeholder="e.g., Penicillin, Latex (leave blank for None Known)"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <Button variant="outline" onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Save Demo Patient</span>
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

