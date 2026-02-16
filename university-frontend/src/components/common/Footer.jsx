import React from 'react';
import { Box, Typography } from '@mui/material';

const Footer = () => (
  <Box
    component="footer"
    sx={{ py: 2, px: 3, mt: 'auto', textAlign: 'center', bgcolor: 'background.paper' }}
  >
    <Typography variant="body2" color="text.secondary">
      &copy; {new Date().getFullYear()} University Management System. All rights reserved.
    </Typography>
  </Box>
);

export default Footer;
