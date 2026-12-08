export const downloadAppointmentPdf = async (appointment) => {
  if (!appointment) return;
  const { generateAppointmentPdf } = await import('./pdfGenerator');
  generateAppointmentPdf(appointment);
};
