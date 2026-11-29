(function () {
  const STORAGE_KEY = 'snpsu_exam_fee_mvp_v2';
  const LEGACY_STORAGE_KEY = 'snpsu_exam_fee_mvp_v1';

  const DEFAULT_EXAM_SUBJECTS = [
    { id: '25BECSE301', code: '25BECSE301', shortName: 'PSM', feeType: 'PSM - 25BECSE301', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE302', code: '25BECSE302', shortName: 'OOPS', feeType: 'OOPS - 25BECSE302', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE303', code: '25BECSE303', shortName: 'DS', feeType: 'DS - 25BECSE303', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE304', code: '25BECSE304', shortName: 'COA', feeType: 'COA - 25BECSE304', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE305', code: '25BECSE305', shortName: 'DBMS', feeType: 'DBMS - 25BECSE305', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE306', code: '25BECSE306', shortName: 'CN', feeType: 'CN - 25BECSE306', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE307', code: '25BECSE307', shortName: 'AI', feeType: 'AI - 25BECSE307', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 },
    { id: '25BECSE308', code: '25BECSE308', shortName: 'CLE', feeType: 'CLE - 25BECSE308', academicYear: '2627', dueDate: '30/11/2026', semester: 'SEM 3', amount: 500 }
  ];

  // Historical paid receipts matching the attached portal screenshot
  const HISTORICAL_RECEIPTS = [
    { id: 'HIST-1', academicYear: '2526', receiptDate: '04/03/2026', semester: 'SEM 1', feeType: 'EXAMINATION FEE', amount: 6000, refId: 'SNPSU-2526-EXM1-8810' },
    { id: 'HIST-2', academicYear: '2526', receiptDate: '01/08/2026', semester: 'SEM 2', feeType: 'EXAMINATION FEE', amount: 6000, refId: 'SNPSU-2526-EXM2-9042' },
    { id: 'HIST-3', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'Tuition Fee', amount: 113410, refId: 'SNPSU-2627-TUI-1102' },
    { id: 'HIST-4', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'Student Affairs Activity Fee', amount: 2000, refId: 'SNPSU-2627-SAA-1103' },
    { id: 'HIST-5', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'Cultural Fee', amount: 2000, refId: 'SNPSU-2627-CUL-1104' },
    { id: 'HIST-6', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'E-Library& Learning Resource Fee', amount: 2000, refId: 'SNPSU-2627-LIB-1105' },
    { id: 'HIST-7', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'Centre of Excellence/Innovation LabFee', amount: 2000, refId: 'SNPSU-2627-LAB-1106' },
    { id: 'HIST-8', academicYear: '2627', receiptDate: '30/08/2026', semester: 'SEM 3', feeType: 'Industry Interaction/Internship Support Fee', amount: 2000, refId: 'SNPSU-2627-IND-1107' }
  ];

  function createInitialState() {
    return {
      mode: 'pending', // 'pending' | 'receipt'
      searchQuery: '',
      subjects: DEFAULT_EXAM_SUBJECTS.map((sub) => ({
        ...sub,
        selected: true,
        paid: false,
        receiptDate: null,
        refId: null,
        paymentMethod: null
      })),
      activePaymentMethod: 'upi',
      pendingPayTargetIds: [],
      activeReceiptItem: null
    };
  }

  function loadState() {
    try {
      // Clear any prior v1 demo payment state so all 8 subjects start Pending cleanly
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.subjects) || parsed.subjects.length !== 8) {
        return createInitialState();
      }
      const hydratedSubjects = DEFAULT_EXAM_SUBJECTS.map((def) => {
        const saved = parsed.subjects.find((s) => s.id === def.id);
        return saved ? { ...saved, ...def, selected: saved.selected, paid: saved.paid, receiptDate: saved.receiptDate, refId: saved.refId, paymentMethod: saved.paymentMethod } : { ...def, selected: true, paid: false, receiptDate: null, refId: null, paymentMethod: null };
      });
      return {
        ...createInitialState(),
        ...parsed,
        subjects: hydratedSubjects,
        searchQuery: '',
        pendingPayTargetIds: [],
        activeReceiptItem: null
      };
    } catch {
      return createInitialState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode: state.mode,
          subjects: state.subjects
        })
      );
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  // DOM References
  const modePendingRadio = document.getElementById('modePending');
  const modeReceiptRadio = document.getElementById('modeReceipt');
  const breadcrumbActive = document.getElementById('breadcrumbActive');
  const sectionHeading = document.getElementById('sectionHeading');
  const feeTableHead = document.getElementById('feeTableHead');
  const feeTableBody = document.getElementById('feeTableBody');
  const paymentSummaryBar = document.getElementById('paymentSummaryBar');
  const allPaidBanner = document.getElementById('allPaidBanner');
  const selectAllToggleBtn = document.getElementById('selectAllToggleBtn');
  const unpayAllBtn = document.getElementById('unpayAllBtn');
  const allPaidUnpayBtn = document.getElementById('allPaidUnpayBtn');
  const selectedCountText = document.getElementById('selectedCountText');
  const totalPayableText = document.getElementById('totalPayableText');
  const payTotalBtn = document.getElementById('payTotalBtn');
  const switchToReceiptsBtn = document.getElementById('switchToReceiptsBtn');

  // Header controls
  const searchToggleBtn = document.getElementById('searchToggleBtn');
  const searchDrawer = document.getElementById('searchDrawer');
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');
  const notifBtn = document.getElementById('notifBtn');
  const notifPopover = document.getElementById('notifPopover');
  const profileBtn = document.getElementById('profileBtn');
  const profilePopover = document.getElementById('profilePopover');
  const resetDemoBtn = document.getElementById('resetDemoBtn');

  // Slide-over drawer
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const navDrawer = document.getElementById('navDrawer');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');

  // Payment modal
  const paymentModalBackdrop = document.getElementById('paymentModalBackdrop');
  const closePaymentModalBtn = document.getElementById('closePaymentModalBtn');
  const cancelPaymentBtn = document.getElementById('cancelPaymentBtn');
  const confirmPayBtn = document.getElementById('confirmPayBtn');
  const paymentFormView = document.getElementById('paymentFormView');
  const paymentSuccessView = document.getElementById('paymentSuccessView');
  const modalSubjectCountBadge = document.getElementById('modalSubjectCountBadge');
  const modalOrderItems = document.getElementById('modalOrderItems');
  const modalTotalAmount = document.getElementById('modalTotalAmount');
  const successRefId = document.getElementById('successRefId');
  const successReceiptDate = document.getElementById('successReceiptDate');
  const successMethod = document.getElementById('successMethod');
  const successAmount = document.getElementById('successAmount');
  const successDoneBtn = document.getElementById('successDoneBtn');
  const successViewReceiptBtn = document.getElementById('successViewReceiptBtn');

  // Receipt modal
  const receiptModalBackdrop = document.getElementById('receiptModalBackdrop');
  const closeReceiptModalBtn = document.getElementById('closeReceiptModalBtn');
  const printReceiptBtn = document.getElementById('printReceiptBtn');
  const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');

  // SVG icons matching screenshot's compact square buttons
  const PDF_ICON_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="8" y1="13" x2="16" y2="13"/>
      <line x1="8" y1="17" x2="13" y2="17"/>
    </svg>`;

  const PRINT_ICON_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9"/>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
      <rect x="6" y="14" width="12" height="8"/>
    </svg>`;

  function formatINR(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN');
  }

  function formatTodayDDMMYYYY() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function generateRefId() {
    const randomPart = Math.floor(100000 + Math.random() * 900000);
    return `SNPSU-EXM-2627-${randomPart}`;
  }

  function getFilteredList(items) {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      return (
        item.feeType.toLowerCase().includes(q) ||
        item.semester.toLowerCase().includes(q) ||
        item.academicYear.toLowerCase().includes(q) ||
        (item.refId && item.refId.toLowerCase().includes(q))
      );
    });
  }

  function render() {
    modePendingRadio.checked = state.mode === 'pending';
    modeReceiptRadio.checked = state.mode === 'receipt';

    if (state.mode === 'pending') {
      breadcrumbActive.textContent = 'Fees Pending';
      sectionHeading.textContent = 'Fees Pending';
      renderPendingView();
    } else {
      breadcrumbActive.textContent = 'Fees / Print Receipt';
      sectionHeading.textContent = 'Fees / Print Receipt';
      renderReceiptsView();
    }
  }

  function renderPendingView() {
    const unpaidSubjects = state.subjects.filter((s) => !s.paid);
    const allUnpaidSelected = unpaidSubjects.length > 0 && unpaidSubjects.every((s) => s.selected);
    const filteredSubjects = getFilteredList(state.subjects);

    feeTableHead.innerHTML = `
      <tr>
        <th class="col-check">
          <input
            type="checkbox"
            class="row-checkbox"
            id="headerSelectAllCheckbox"
            aria-label="Select all unpaid subjects"
            ${allUnpaidSelected ? 'checked' : ''}
            ${unpaidSubjects.length === 0 ? 'disabled' : ''}
          />
        </th>
        <th>Academic Year</th>
        <th>Date / Due Date</th>
        <th>Semester</th>
        <th>Fee Type (Subject &amp; Code)</th>
        <th>Amount</th>
        <th>Status</th>
        <th class="text-right">Action</th>
      </tr>
    `;

    if (filteredSubjects.length === 0) {
      feeTableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; padding: 24px; color: #64748b;">
            No subjects match your search filter.
          </td>
        </tr>
      `;
    } else {
      feeTableBody.innerHTML = filteredSubjects
        .map((sub) => {
          const isPaid = sub.paid;
          return `
            <tr data-subject-id="${sub.id}">
              <td class="col-check">
                <input
                  type="checkbox"
                  class="row-checkbox subject-checkbox"
                  data-id="${sub.id}"
                  aria-label="Select ${sub.feeType}"
                  ${sub.selected && !isPaid ? 'checked' : ''}
                  ${isPaid ? 'disabled' : ''}
                />
              </td>
              <td>${sub.academicYear}</td>
              <td>${isPaid ? sub.receiptDate : sub.dueDate}</td>
              <td>${sub.semester}</td>
              <td>
                <div class="subject-cell">
                  <span class="fee-category-tag">EXAMINATION FEE</span>
                  <span class="subject-name-code">${sub.feeType}</span>
                </div>
              </td>
              <td class="amount-cell">${sub.amount}</td>
              <td>
                <span class="status-badge ${isPaid ? 'status-paid' : 'status-pending'}">
                  ${isPaid ? 'Paid' : 'Pending'}
                </span>
              </td>
              <td class="actions-cell">
                <div class="action-group">
                  ${
                    isPaid
                      ? `<button type="button" class="btn-unpay-single unpay-one-btn" data-id="${sub.id}" title="Revert to Pending">Unpay</button>`
                      : `<button type="button" class="btn-pay-single pay-one-btn" data-id="${sub.id}">Pay ${formatINR(sub.amount)}</button>`
                  }
                  <button
                    type="button"
                    class="sq-action-btn sq-coral view-pdf-btn"
                    data-id="${sub.id}"
                    data-source="subject"
                    title="${isPaid ? 'View PDF Receipt' : 'View Fee Challan PDF'}"
                    aria-label="PDF"
                  >${PDF_ICON_SVG}</button>
                  <button
                    type="button"
                    class="sq-action-btn sq-teal print-receipt-btn"
                    data-id="${sub.id}"
                    data-source="subject"
                    title="${isPaid ? 'Print / Download Receipt' : 'Preview Fee Details'}"
                    aria-label="Print Receipt"
                  >${PRINT_ICON_SVG}</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    // Update Summary Bar
    if (unpaidSubjects.length === 0) {
      paymentSummaryBar.classList.add('hidden');
      allPaidBanner.classList.remove('hidden');
    } else {
      allPaidBanner.classList.add('hidden');
      paymentSummaryBar.classList.remove('hidden');

      const selectedUnpaid = unpaidSubjects.filter((s) => s.selected);
      const totalPayable = selectedUnpaid.reduce((sum, s) => sum + s.amount, 0);

      selectedCountText.textContent = `${selectedUnpaid.length} of ${unpaidSubjects.length} Subjects Selected`;
      totalPayableText.textContent = formatINR(totalPayable);
      payTotalBtn.textContent = `Pay Total ${formatINR(totalPayable)}`;
      payTotalBtn.disabled = selectedUnpaid.length === 0;
      selectAllToggleBtn.textContent = allUnpaidSelected ? 'Deselect All' : 'Select All';
      const hasPaidSubjects = state.subjects.some((s) => s.paid);
      unpayAllBtn.classList.toggle('hidden', !hasPaidSubjects);
    }
  }

  function renderReceiptsView() {
    paymentSummaryBar.classList.add('hidden');
    allPaidBanner.classList.add('hidden');

    const paidSubjects = state.subjects
      .filter((s) => s.paid)
      .map((s) => ({
        id: s.id,
        academicYear: s.academicYear,
        receiptDate: s.receiptDate,
        semester: s.semester,
        feeType: `EXAMINATION FEE (${s.feeType})`,
        amount: s.amount,
        refId: s.refId,
        isExamSubject: true
      }));

    const allReceipts = [...paidSubjects, ...HISTORICAL_RECEIPTS];
    const filteredReceipts = getFilteredList(allReceipts);

    feeTableHead.innerHTML = `
      <tr>
        <th>Academic Year</th>
        <th>Receipt Date</th>
        <th>Semester</th>
        <th>Fee Type</th>
        <th>Amount</th>
        <th class="text-right"></th>
      </tr>
    `;

    if (filteredReceipts.length === 0) {
      feeTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding: 24px; color: #64748b;">
            No receipts match your search filter.
          </td>
        </tr>
      `;
      return;
    }

    feeTableBody.innerHTML = filteredReceipts
      .map((item) => {
        return `
          <tr>
            <td>${item.academicYear}</td>
            <td>${item.receiptDate}</td>
            <td>${item.semester}</td>
            <td>${item.feeType}</td>
            <td class="amount-cell">${item.amount}</td>
            <td class="actions-cell">
              <div class="action-group">
                ${
                  item.isExamSubject
                    ? `<button type="button" class="btn-unpay-single unpay-one-btn" data-id="${item.id}" title="Revert to Pending">Unpay</button>`
                    : ''
                }
                <button
                  type="button"
                  class="sq-action-btn sq-coral view-pdf-btn"
                  data-id="${item.id}"
                  data-source="receipt"
                  title="Open PDF Receipt"
                  aria-label="Open PDF Receipt"
                >${PDF_ICON_SVG}</button>
                <button
                  type="button"
                  class="sq-action-btn sq-teal print-receipt-btn"
                  data-id="${item.id}"
                  data-source="receipt"
                  title="Print / Download Receipt"
                  aria-label="Print Receipt"
                >${PRINT_ICON_SVG}</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // Open Payment Modal for 1 or multiple subject IDs
  function openPaymentModal(subjectIds) {
    const targets = state.subjects.filter((s) => subjectIds.includes(s.id) && !s.paid);
    if (targets.length === 0) return;

    state.pendingPayTargetIds = targets.map((t) => t.id);
    const total = targets.reduce((sum, s) => sum + s.amount, 0);

    modalSubjectCountBadge.textContent = `${targets.length} ${targets.length === 1 ? 'Subject' : 'Subjects'}`;
    modalOrderItems.innerHTML = targets
      .map(
        (s) => `
        <li>
          <span>EXAMINATION FEE • <strong>${s.feeType}</strong></span>
          <span>${formatINR(s.amount)}</span>
        </li>
      `
      )
      .join('');

    modalTotalAmount.textContent = formatINR(total);
    confirmPayBtn.textContent = `Confirm & Pay ${formatINR(total)}`;
    confirmPayBtn.disabled = false;

    paymentFormView.classList.remove('hidden');
    paymentSuccessView.classList.add('hidden');
    paymentModalBackdrop.classList.remove('hidden');
  }

  function closePaymentModal() {
    paymentModalBackdrop.classList.add('hidden');
  }

  function processSimulatedPayment() {
    const targets = state.subjects.filter((s) => state.pendingPayTargetIds.includes(s.id) && !s.paid);
    if (targets.length === 0) return;

    confirmPayBtn.disabled = true;
    confirmPayBtn.textContent = 'Processing Payment...';

    setTimeout(() => {
      const refId = generateRefId();
      const today = formatTodayDDMMYYYY();
      const methodLabels = {
        upi: 'UPI',
        card: 'Debit / Credit Card',
        netbanking: 'Net Banking'
      };
      const methodLabel = methodLabels[state.activePaymentMethod] || 'UPI';
      const total = targets.reduce((sum, s) => sum + s.amount, 0);

      state.subjects = state.subjects.map((sub) => {
        if (state.pendingPayTargetIds.includes(sub.id)) {
          return {
            ...sub,
            paid: true,
            selected: false,
            receiptDate: today,
            refId: refId,
            paymentMethod: methodLabel
          };
        }
        return sub;
      });

      saveState();
      render();

      successRefId.textContent = refId;
      successReceiptDate.textContent = today;
      successMethod.textContent = methodLabel;
      successAmount.textContent = formatINR(total);

      paymentFormView.classList.add('hidden');
      paymentSuccessView.classList.remove('hidden');
      confirmPayBtn.disabled = false;
    }, 550);
  }

  // Receipt Preview / Print Modal
  function openReceiptModal(itemId) {
    let record = null;
    const subj = state.subjects.find((s) => s.id === itemId);
    if (subj) {
      record = {
        academicYear: subj.academicYear,
        receiptDate: subj.paid ? subj.receiptDate : subj.dueDate,
        semester: subj.semester,
        feeType: `EXAMINATION FEE — ${subj.feeType}`,
        amount: subj.amount,
        refId: subj.paid ? subj.refId : `CHALLAN-${subj.code}`,
        paid: subj.paid
      };
    } else {
      const hist = HISTORICAL_RECEIPTS.find((h) => h.id === itemId);
      if (hist) {
        record = { ...hist, paid: true };
      }
    }

    if (!record) return;
    state.activeReceiptItem = record;

    const stamp = document.getElementById('receiptStamp');
    stamp.textContent = record.paid ? 'PAID' : 'PENDING CHALLAN';
    stamp.classList.toggle('pending-stamp', !record.paid);

    document.getElementById('rMetaRef').textContent = record.refId;
    document.getElementById('rMetaDate').textContent = record.receiptDate;
    document.getElementById('rMetaYear').textContent = record.academicYear;
    document.getElementById('rMetaSem').textContent = record.semester;

    document.getElementById('receiptDetailBody').innerHTML = `
      <tr>
        <td>${record.feeType}</td>
        <td>${record.paid ? 'Paid' : 'Pending'}</td>
        <td class="text-right">${formatINR(record.amount)}</td>
      </tr>
      <tr>
        <td colspan="2"><strong>Total Amount</strong></td>
        <td class="text-right"><strong>${formatINR(record.amount)}</strong></td>
      </tr>
    `;

    receiptModalBackdrop.classList.remove('hidden');
  }

  function downloadCurrentReceiptText() {
    const r = state.activeReceiptItem;
    if (!r) return;
    const lines = [
      'SAPTHAGIRI NPS UNIVERSITY',
      'Official Fee Receipt / Challan',
      '----------------------------------------',
      `Student Name  : Aarav Sharma`,
      `USN           : 25BECSE042`,
      `Reference No  : ${r.refId}`,
      `Date          : ${r.receiptDate}`,
      `Academic Year : ${r.academicYear}`,
      `Semester      : ${r.semester}`,
      `Fee Type      : ${r.feeType}`,
      `Status        : ${r.paid ? 'PAID' : 'PENDING'}`,
      `Amount        : ${formatINR(r.amount)}`,
      '----------------------------------------',
      'Generated via Sapthagiri NPS University Student Portal'
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.refId}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function unpaySubject(subjectId) {
    state.subjects = state.subjects.map((sub) => {
      if (sub.id !== subjectId) return sub;
      return {
        ...sub,
        paid: false,
        selected: true,
        receiptDate: null,
        refId: null,
        paymentMethod: null
      };
    });
    saveState();
    render();
  }

  function unpayAllSubjects() {
    state.subjects = state.subjects.map((sub) => ({
      ...sub,
      paid: false,
      selected: true,
      receiptDate: null,
      refId: null,
      paymentMethod: null
    }));
    saveState();
    render();
  }

  function resetDemoState() {
    state = createInitialState();
    saveState();
    render();
    closeAllPopovers();
    closeNavDrawer();
  }

  function closeAllPopovers() {
    notifPopover.classList.add('hidden');
    profilePopover.classList.add('hidden');
  }

  function openNavDrawer() {
    drawerBackdrop.classList.remove('hidden');
    navDrawer.classList.remove('hidden');
  }

  function closeNavDrawer() {
    drawerBackdrop.classList.add('hidden');
    navDrawer.classList.add('hidden');
  }

  // Event Listeners
  modePendingRadio.addEventListener('change', () => {
    state.mode = 'pending';
    saveState();
    render();
  });

  modeReceiptRadio.addEventListener('change', () => {
    state.mode = 'receipt';
    saveState();
    render();
  });

  switchToReceiptsBtn.addEventListener('click', () => {
    state.mode = 'receipt';
    saveState();
    render();
  });

  // Table delegated events
  feeTableHead.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'headerSelectAllCheckbox') {
      const checked = e.target.checked;
      state.subjects = state.subjects.map((s) => (s.paid ? s : { ...s, selected: checked }));
      render();
    }
  });

  feeTableBody.addEventListener('change', (e) => {
    if (e.target && e.target.classList.contains('subject-checkbox')) {
      const id = e.target.getAttribute('data-id');
      const checked = e.target.checked;
      state.subjects = state.subjects.map((s) => (s.id === id ? { ...s, selected: checked } : s));
      render();
    }
  });

  feeTableBody.addEventListener('click', (e) => {
    const payOneBtn = e.target.closest('.pay-one-btn');
    if (payOneBtn) {
      openPaymentModal([payOneBtn.getAttribute('data-id')]);
      return;
    }

    const unpayOneBtn = e.target.closest('.unpay-one-btn');
    if (unpayOneBtn) {
      unpaySubject(unpayOneBtn.getAttribute('data-id'));
      return;
    }

    const pdfBtn = e.target.closest('.view-pdf-btn');
    if (pdfBtn) {
      openReceiptModal(pdfBtn.getAttribute('data-id'));
      return;
    }

    const printBtn = e.target.closest('.print-receipt-btn');
    if (printBtn) {
      openReceiptModal(printBtn.getAttribute('data-id'));
    }
  });

  selectAllToggleBtn.addEventListener('click', () => {
    const unpaid = state.subjects.filter((s) => !s.paid);
    const allSelected = unpaid.every((s) => s.selected);
    state.subjects = state.subjects.map((s) => (s.paid ? s : { ...s, selected: !allSelected }));
    render();
  });

  unpayAllBtn.addEventListener('click', unpayAllSubjects);
  allPaidUnpayBtn.addEventListener('click', unpayAllSubjects);

  payTotalBtn.addEventListener('click', () => {
    const selectedIds = state.subjects.filter((s) => !s.paid && s.selected).map((s) => s.id);
    openPaymentModal(selectedIds);
  });

  // Payment modal method tabs & chips
  document.querySelectorAll('.pay-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const method = tab.getAttribute('data-method');
      state.activePaymentMethod = method;
      document.querySelectorAll('.pay-tab').forEach((t) => {
        const active = t.getAttribute('data-method') === method;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      ['upi', 'card', 'netbanking'].forEach((m) => {
        document.getElementById(`panel-${m}`).classList.toggle('hidden', m !== method);
      });
    });
  });

  document.querySelectorAll('.upi-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.upi-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      document.getElementById('upiIdInput').value = chip.getAttribute('data-upi');
    });
  });

  document.querySelectorAll('.bank-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.bank-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      document.getElementById('bankSelect').value = chip.getAttribute('data-bank');
    });
  });

  confirmPayBtn.addEventListener('click', processSimulatedPayment);
  closePaymentModalBtn.addEventListener('click', closePaymentModal);
  cancelPaymentBtn.addEventListener('click', closePaymentModal);
  successDoneBtn.addEventListener('click', closePaymentModal);
  successViewReceiptBtn.addEventListener('click', () => {
    closePaymentModal();
    state.mode = 'receipt';
    saveState();
    render();
  });

  paymentModalBackdrop.addEventListener('click', (e) => {
    if (e.target === paymentModalBackdrop) closePaymentModal();
  });

  // Receipt modal
  closeReceiptModalBtn.addEventListener('click', () => receiptModalBackdrop.classList.add('hidden'));
  receiptModalBackdrop.addEventListener('click', (e) => {
    if (e.target === receiptModalBackdrop) receiptModalBackdrop.classList.add('hidden');
  });
  printReceiptBtn.addEventListener('click', () => window.print());
  downloadReceiptBtn.addEventListener('click', downloadCurrentReceiptText);

  // Header controls
  searchToggleBtn.addEventListener('click', () => {
    searchDrawer.classList.toggle('hidden');
    if (!searchDrawer.classList.contains('hidden')) {
      searchInput.focus();
    }
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    render();
  });

  searchClearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    render();
  });

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasHidden = notifPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) {
      notifPopover.classList.remove('hidden');
      document.getElementById('notifDot').classList.add('hidden');
    }
  });

  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasHidden = profilePopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) profilePopover.classList.remove('hidden');
  });

  resetDemoBtn.addEventListener('click', resetDemoState);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.popover-anchor')) {
      closeAllPopovers();
    }
  });

  // Drawer
  menuToggleBtn.addEventListener('click', openNavDrawer);
  drawerCloseBtn.addEventListener('click', closeNavDrawer);
  drawerBackdrop.addEventListener('click', closeNavDrawer);
  document.querySelectorAll('.drawer-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nav = btn.getAttribute('data-nav');
      if (nav === 'pending') {
        state.mode = 'pending';
        saveState();
        render();
        closeNavDrawer();
      } else if (nav === 'receipt') {
        state.mode = 'receipt';
        saveState();
        render();
        closeNavDrawer();
      } else if (nav === 'reset') {
        resetDemoState();
      }
    });
  });

  // Initial render
  render();
})();
