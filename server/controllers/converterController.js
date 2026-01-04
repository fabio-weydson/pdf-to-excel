import { extractTextFromPdf, parseBankStatementStr } from '../services/pdfService.js';
import { convertToCsv, convertToExcel, convertToText } from '../services/conversionService.js';

export const convertFile = async (c) => {
  const { filePath, format, userId } = await c.req.json();


  const t = c.get('t');
  const supabase = c.get('supabase');


  if (!supabase) {
    return c.json({ error: 'Supabase client not initialized' }, 500);
  }


  if (!filePath || !format) {
    return c.json({ error: t('missing_params') }, 400);
  }

  try {
    console.log('--- Downloading file from Supabase ---');
    // 1. Download file from Supabase
    const { data: fileData, error: downloadError } = await supabase
      .storage
      .from('bank-statements')
      .download(filePath);

    if (downloadError) {
      console.error('Supabase download error:', downloadError);
      return c.json({ error: t('download_error'), details: downloadError }, 500);
    }

    // 2. Parse PDF
    const arrayBuffer = await fileData.arrayBuffer();
    const pdfData = new Uint8Array(arrayBuffer);
    const text = await extractTextFromPdf(pdfData);
    const transactions = parseBankStatementStr(text);
    
    console.log('--- Transactions parsed ---');
    console.log('Transactions count:', transactions.length);
    
    if (transactions.length === 0) {
      return c.json({ error: t('no_transactions') }, 400);
    }

    // 3. Convert
    let outputBuffer;
    let contentType;
    let extension;

    switch (format.toLowerCase()) {
      case 'csv':
        outputBuffer = Buffer.from(convertToCsv(transactions));
        contentType = 'text/csv';
        extension = 'csv';
        break;
      case 'xlsx':
        outputBuffer = convertToExcel(transactions);
        contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        extension = 'xlsx';
        break;
      case 'txt':
        outputBuffer = Buffer.from(convertToText(transactions));
        contentType = 'text/plain';
        extension = 'txt';
        break;
      default:
        return c.json({ error: t('invalid_format') }, 400);
    }

    // 4. Upload result to Supabase
    // Using simple regex to get filename instead of path.basename which might not be available
    const fileNameMatch = filePath.match(/\/([^\/]+)\.[^\.]+$/);
    const fileName = fileNameMatch ? fileNameMatch[1] : 'file';
    const outputFilePath = `${userId || 'anonymous'}/converted/${fileName}_${Date.now()}.${extension}`;

    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('bank-statements')
      .upload(outputFilePath, outputBuffer, {
        contentType: contentType,
        upsert: false
      });

    if (uploadError) {
      console.error('Supabase upload error:', uploadError);
      return c.json({ error: t('upload_error'), details: uploadError }, 500);
    }

    // 5. Get Signed URL
    console.log('Generating signed URL for:', outputFilePath);
    const { data: signedUrlData, error: urlError } = await supabase
      .storage
      .from('bank-statements')
      .createSignedUrl(outputFilePath, 60 * 60); // 1 hour

    if (urlError) {
      console.error('Supabase URL error object:', JSON.stringify(urlError, null, 2));
      return c.json({ error: t('url_error'), details: urlError }, 500);
    }

    console.log('Signed URL:', signedUrlData?.signedUrl);

    const baseUrl = new URL(c.req.url).origin;
    const proxiedUrl = `${baseUrl}/api/download?path=${encodeURIComponent(outputFilePath)}`;

    return c.json({
      message: t('conversion_success'),
      downloadUrl: proxiedUrl,
      transactionsCount: transactions.length,
      transactions: transactions
    });

  } catch (error) {
    console.error('Conversion error:', error);
    return c.json({ error: t('internal_error'), details: error.message }, 500);
  }
};

export const proxyDownload = async (c) => {
  const path = c.req.query('path');
  const supabase = c.get('supabase');
  
  if (!path || !supabase) {
    return c.json({ error: 'Missing path or client' }, 400);
  }

  try {
    const { data, error } = await supabase.storage.from('bank-statements').download(path);
    
    if (error || !data) {
      console.error('Proxy download error:', error);
      return c.json({ error: 'File not found' }, 404);
    }

    const fileName = path.split('/').pop();
    
    return new Response(data, {
      headers: {
        'Content-Type': data.type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${fileName}"`
      }
    });
  } catch (err) {
    console.error('Download proxy internal error:', err);
    return c.json({ error: 'Internal server error' }, 500);
  }
};

