const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const TurndownService = require('turndown');
const cors = require('cors');

const app = express();
const port = 3000;

// Enable CORS so your React frontend can safely talk to this backend
app.use(cors());

// Set up Multer to keep the uploaded file in memory (RAM) instead of saving it to disk
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const turndownService = new TurndownService();

app.post('/api/convert', upload.single('document'), async (req, res) => {
    try {
        // Ensure a file was actually sent by the frontend
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }

        const fileBuffer = req.file.buffer;
        const mimeType = req.file.mimetype;
        let markdownOutput = '';

        console.log(`Receiving and processing file type: ${mimeType}`);

        if (mimeType === 'application/pdf') {
            const pdfData = await pdfParse(fileBuffer);
            
            // Clean up the extracted PDF text to look more like Markdown paragraphs
            markdownOutput = pdfData.text.replace(/\n\s*\n/g, '\n\n').trim();

        } else if (
            mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
            mimeType === 'application/msword'
        ) {
            const result = await mammoth.convertToHtml({ buffer: fileBuffer });
            
            // Convert the extracted HTML from the Word doc into pure Markdown
            markdownOutput = turndownService.turndown(result.value);

        } else {
            return res.status(400).json({ 
                error: 'Unsupported file type. Please upload a .pdf or .docx file.' 
            });
        }

        res.json({ 
            success: true, 
            filename: req.file.originalname,
            markdown: markdownOutput 
        });

    } catch (error) {
        console.error('Conversion Error:', error);
        res.status(500).json({ error: 'An error occurred while converting the document.' });
    }
});

app.listen(port, () => {
    console.log(`✅ Backend Server is live!`);
    console.log(`🔗 Listening for React frontend requests at http://localhost:${port}/api/convert`);
});