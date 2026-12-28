const PDFDocument = require('pdfkit');

function buildPerformanceReportPdf({ report, user, profile }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 110).fill('#1c2463');
    doc
      .fillColor('#ffffff')
      .fontSize(22)
      .font('Helvetica-Bold')
      .text('Complete Interview Assistant', 48, 34);
    doc
      .fillColor('#6ee7f7')
      .fontSize(12)
      .font('Helvetica')
      .text('Consolidated Interview Readiness Report', 48, 64);

    doc
      .fillColor('#cbd5f5')
      .fontSize(9)
      .text(`Generated: ${new Date(report.createdAt || Date.now()).toLocaleString()}`, 48, 84);

    doc.y = 132;

    // Candidate Info Card
    doc.roundedRect(48, 128, doc.page.width - 96, 68, 8).fillAndStroke('#f4f2ff', '#d6d2f8');
    doc.fillColor('#1c2463').fontSize(12).font('Helvetica-Bold').text('Candidate Summary', 64, 140);
    doc.fillColor('#334155').fontSize(10).font('Helvetica');
    doc.text(`Name: ${user?.fullName || 'N/A'}`, 64, 160);
    doc.text(`Email: ${user?.email || 'N/A'}`, 64, 174);
    doc.text(`Target Role: ${profile?.targetRole || 'Software Developer'}`, 310, 160);
    doc.text(`Experience Level: ${profile?.experienceLevel || 'Fresher'}`, 310, 174);

    // Overall Readiness Score
    doc.y = 216;
    doc.fillColor('#1c2463').fontSize(14).font('Helvetica-Bold').text('Overall Readiness Score', 48, 216);
    const overallText =
      report.overallReadinessScore !== null && report.overallReadinessScore !== undefined
        ? `${report.overallReadinessScore}% — ${report.readinessLabel}`
        : 'Pending (Complete at least one module)';
    doc
      .fillColor('#6366f1')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text(overallText, 48, 236);
    if (report.isProvisional) {
      doc
        .fillColor('#b45309')
        .fontSize(9)
        .font('Helvetica')
        .text(
          `Provisional report: calculated using completed modules only. Pending: ${report.pendingModules.join(', ')}`,
          48,
          262
        );
    }

    // Module Scorecards Table
    let y = 290;
    doc.fillColor('#1c2463').fontSize(13).font('Helvetica-Bold').text('Module Scorecards', 48, y);
    y += 22;

    const scoreRows = [
      ['Resume Analysis', report.scores.resume, `${report.weightsUsed.resume}%`],
      ['Aptitude Assessment', report.scores.aptitude, `${report.weightsUsed.aptitude}%`],
      ['Technical Coding', report.scores.coding, `${report.weightsUsed.coding}%`],
      ['AI Interview', report.scores.interview, `${report.weightsUsed.interview}%`],
      ['Communication', report.scores.communication, `${report.weightsUsed.communication}%`],
    ];

    doc.rect(48, y, doc.page.width - 96, 22).fill('#28317a');
    doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
    doc.text('Module', 60, y + 6);
    doc.text('Score', 290, y + 6);
    doc.text('Weight', 420, y + 6);
    y += 22;

    scoreRows.forEach(([label, score, weight], idx) => {
      doc.rect(48, y, doc.page.width - 96, 24).fill(idx % 2 === 0 ? '#f8f7ff' : '#ffffff');
      doc.fillColor('#1e293b').fontSize(10).font('Helvetica');
      doc.text(label, 60, y + 7);
      doc.text(score !== null && score !== undefined ? `${score}%` : 'Pending', 290, y + 7);
      doc.text(weight, 420, y + 7);
      y += 24;
    });

    y += 18;
    if (report.aiSummary) {
      doc.fillColor('#1c2463').fontSize(13).font('Helvetica-Bold').text('AI Readiness Summary', 48, y);
      y += 18;
      doc.fillColor('#334155').fontSize(10).font('Helvetica').text(report.aiSummary, 48, y, {
        width: doc.page.width - 96,
      });
      y = doc.y + 14;
    }

    const addListSection = (title, items, color) => {
      if (!items || !items.length) return;
      if (y > doc.page.height - 120) {
        doc.addPage();
        y = 48;
      }
      doc.fillColor(color).fontSize(12).font('Helvetica-Bold').text(title, 48, y);
      y += 16;
      doc.fillColor('#334155').fontSize(10).font('Helvetica');
      items.forEach((item) => {
        if (y > doc.page.height - 60) {
          doc.addPage();
          y = 48;
        }
        doc.text(`• ${item}`, 58, y, { width: doc.page.width - 106 });
        y = doc.y + 4;
      });
      y += 10;
    };

    addListSection('Strengths', report.strengths, '#059669');
    addListSection('Areas for Improvement', report.weaknesses, '#d97706');
    addListSection('Personalized Recommendations', report.recommendations, '#4f46e5');

    // Footer
    doc
      .fillColor('#64748b')
      .fontSize(8)
      .text(
        'Complete Interview Assistant — Academic Project Performance Report. Scores reflect actual stored assessment attempts.',
        48,
        doc.page.height - 36,
        { align: 'center', width: doc.page.width - 96 }
      );

    doc.end();
  });
}

module.exports = { buildPerformanceReportPdf };
