import React, { useState, useRef, useCallback } from 'react';
import {
    Box,
    Typography,
    Button,
    CircularProgress,
    Alert,
    Card,
    CardContent,
    MenuItem,
    TextField,
    Collapse,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    LinearProgress,
} from '@mui/material';
import {
    CloudUpload,
    Download,
    Delete,
    CheckCircle,
    Error as ErrorIcon,
    Warning as WarningIcon,
    ExpandMore,
    ExpandLess,
    InsertDriveFile,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';
import facultyService from '../../api/facultyService';
import courseService from '../../api/courseService';

const ENTITY_OPTIONS = [
    { value: 'students', label: 'Students' },
    { value: 'faculty', label: 'Faculty' },
    { value: 'courses', label: 'Courses' },
];

const uploadServiceMap = {
    students: studentService.bulkUploadStudents,
    faculty: facultyService.bulkUploadFaculty,
    courses: courseService.bulkUploadCourses,
};

const templateServiceMap = {
    students: studentService.downloadStudentTemplate,
    faculty: facultyService.downloadFacultyTemplate,
    courses: courseService.downloadCourseTemplate,
};

const BulkUploadPage = () => {
    useAuth();
    const fileInputRef = useRef(null);
    const [entityType, setEntityType] = useState('students');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [results, setResults] = useState(null);
    const [showErrors, setShowErrors] = useState(false);
    const [showWarnings, setShowWarnings] = useState(false);
    const [dragOver, setDragOver] = useState(false);

    // --- File handling ---
    const handleFileSelect = useCallback((file) => {
        if (!file) return;
        if (!file.name.endsWith('.csv')) {
            toast.error('Please select a CSV file.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('File size must be less than 5 MB.');
            return;
        }
        setSelectedFile(file);
        setResults(null);
    }, []);

    const handleInputChange = (e) => {
        if (e.target.files?.[0]) handleFileSelect(e.target.files[0]);
    };

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files?.[0]) handleFileSelect(e.dataTransfer.files[0]);
    }, [handleFileSelect]);

    const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
    const handleDragLeave = () => setDragOver(false);

    const handleClear = () => {
        setSelectedFile(null);
        setResults(null);
        setShowErrors(false);
        setShowWarnings(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // --- Upload ---
    const handleUpload = async () => {
        if (!selectedFile) {
            toast.warning('Please select a file first.');
            return;
        }
        setUploading(true);
        setResults(null);
        try {
            const uploadFn = uploadServiceMap[entityType];
            const data = await uploadFn(selectedFile);
            setResults(data);
            if (data.summary?.errors === 0) {
                toast.success(`Successfully imported ${data.summary.imported} ${entityType}!`);
            } else {
                toast.info(`Import complete: ${data.summary.imported} imported, ${data.summary.errors} error(s).`);
            }
        } catch (err) {
            const msg = err.response?.data?.error || 'Upload failed. Please try again.';
            toast.error(typeof msg === 'string' ? msg : 'Upload failed.');
            setResults(null);
        } finally {
            setUploading(false);
        }
    };

    // --- Template download ---
    const handleDownloadTemplate = async () => {
        try {
            const downloadFn = templateServiceMap[entityType];
            await downloadFn();
            toast.success('Template downloaded!');
        } catch {
            toast.error('Failed to download template.');
        }
    };

    // --- Entity switch resets results ---
    const handleEntityChange = (e) => {
        setEntityType(e.target.value);
        handleClear();
    };

    const summary = results?.summary;
    const errors = results?.details?.errors || [];
    const warnings = results?.details?.warnings || [];

    return (
        <Layout>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={700}>
                    Bulk Upload
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Import students, faculty, or courses from a CSV file
                </Typography>
            </Box>

            {/* Controls row */}
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                <TextField
                    select
                    label="Entity Type"
                    value={entityType}
                    onChange={handleEntityChange}
                    size="small"
                    sx={{ minWidth: 180 }}
                >
                    {ENTITY_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                            {opt.label}
                        </MenuItem>
                    ))}
                </TextField>

                <Button
                    variant="outlined"
                    startIcon={<Download />}
                    onClick={handleDownloadTemplate}
                >
                    Download CSV Template
                </Button>
            </Box>

            {/* Drop zone */}
            <Card
                variant="outlined"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                sx={{
                    mb: 3,
                    border: '2px dashed',
                    borderColor: dragOver ? 'primary.main' : 'divider',
                    bgcolor: dragOver ? 'action.hover' : 'background.paper',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    '&:hover': { borderColor: 'primary.light' },
                }}
                onClick={() => fileInputRef.current?.click()}
            >
                <CardContent sx={{ textAlign: 'center', py: 5 }}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv"
                        style={{ display: 'none' }}
                        onChange={handleInputChange}
                    />
                    {selectedFile ? (
                        <Box>
                            <InsertDriveFile sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                            <Typography variant="h6">{selectedFile.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                                {(selectedFile.size / 1024).toFixed(1)} KB
                            </Typography>
                        </Box>
                    ) : (
                        <Box>
                            <CloudUpload sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                            <Typography variant="h6" color="text.secondary">
                                Drag & drop a CSV file here, or click to browse
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Maximum file size: 5 MB
                            </Typography>
                        </Box>
                    )}
                </CardContent>
            </Card>

            {/* Action buttons */}
            <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <Button
                    variant="contained"
                    startIcon={uploading ? <CircularProgress size={18} color="inherit" /> : <CloudUpload />}
                    onClick={handleUpload}
                    disabled={!selectedFile || uploading}
                >
                    {uploading ? 'Uploading…' : 'Upload'}
                </Button>
                <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<Delete />}
                    onClick={handleClear}
                    disabled={!selectedFile && !results}
                >
                    Clear
                </Button>
            </Box>

            {uploading && <LinearProgress sx={{ mb: 3 }} />}

            {/* Results summary */}
            {summary && (
                <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                        Import Results
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        <SummaryCard label="Total Rows" value={summary.total_rows} color="#1976d2" />
                        <SummaryCard label="Imported" value={summary.imported} color="#2e7d32" />
                        <SummaryCard label="Errors" value={summary.errors} color="#d32f2f" />
                        <SummaryCard label="Warnings" value={summary.warnings} color="#ed6c02" />
                    </Box>

                    {summary.errors === 0 && summary.warnings === 0 && (
                        <Alert severity="success" icon={<CheckCircle />} sx={{ mt: 2 }}>
                            All {summary.imported} records imported successfully with no issues!
                        </Alert>
                    )}

                    {/* Error details */}
                    {errors.length > 0 && (
                        <Box sx={{ mt: 2 }}>
                            <Button
                                size="small"
                                color="error"
                                startIcon={<ErrorIcon />}
                                endIcon={showErrors ? <ExpandLess /> : <ExpandMore />}
                                onClick={() => setShowErrors(!showErrors)}
                            >
                                {showErrors ? 'Hide' : 'Show'} Errors ({errors.length})
                            </Button>
                            <Collapse in={showErrors}>
                                <DetailTable rows={errors} type="error" />
                            </Collapse>
                        </Box>
                    )}

                    {/* Warning details */}
                    {warnings.length > 0 && (
                        <Box sx={{ mt: 2 }}>
                            <Button
                                size="small"
                                color="warning"
                                startIcon={<WarningIcon />}
                                endIcon={showWarnings ? <ExpandLess /> : <ExpandMore />}
                                onClick={() => setShowWarnings(!showWarnings)}
                            >
                                {showWarnings ? 'Hide' : 'Show'} Warnings ({warnings.length})
                            </Button>
                            <Collapse in={showWarnings}>
                                <DetailTable rows={warnings} type="warning" />
                            </Collapse>
                        </Box>
                    )}
                </Box>
            )}
        </Layout>
    );
};

/* ---------- Helper components ---------- */

const SummaryCard = ({ label, value, color }) => (
    <Card sx={{ minWidth: 140, flex: '1 1 140px' }}>
        <CardContent sx={{ textAlign: 'center', py: 2 }}>
            <Typography variant="h4" fontWeight={700} sx={{ color }}>
                {value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
                {label}
            </Typography>
        </CardContent>
    </Card>
);

const DetailTable = ({ rows, type }) => (
    <TableContainer component={Paper} variant="outlined" sx={{ mt: 1, maxHeight: 320 }}>
        <Table size="small" stickyHeader>
            <TableHead>
                <TableRow>
                    <TableCell sx={{ fontWeight: 700, width: 80 }}>Row</TableCell>
                    <TableCell sx={{ fontWeight: 700, width: 160 }}>Field</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Message</TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.map((r, i) => (
                    <TableRow key={i}>
                        <TableCell>
                            <Chip
                                label={r.row}
                                size="small"
                                color={type === 'error' ? 'error' : 'warning'}
                                variant="outlined"
                            />
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace' }}>{r.field}</TableCell>
                        <TableCell>{r.message}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </TableContainer>
);

export default BulkUploadPage;
