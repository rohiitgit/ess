import React, { useState } from 'react';
import {
  AppBar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  useTheme,
  useMediaQuery,
  alpha,
  Chip,
  Badge,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
  Description as DocumentIcon,
  AccessTime as AttendanceIcon,
  Logout as LogoutIcon,
  AccountCircle,
  TrendingUp as TrendingUpIcon,
  EventNote as LeaveIcon,
  SupervisorAccount as ManagerIcon,
  Assignment as HRDocIcon,
  Notifications as NotificationsIcon,
  AdminPanelSettings as AdminIcon,
  Assessment as TemplateIcon,
  Analytics as AnalyticsIcon,
  People as PeopleIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';

const drawerWidth = 280;

const Layout = ({ children }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();

  const appName = import.meta.env.VITE_APP_NAME || 'ESS Portal';

  const getMenuItems = () => {
    const baseItems = [
      { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
      { text: 'Attendance', icon: <AttendanceIcon />, path: '/attendance' },
      { text: 'Leaves', icon: <LeaveIcon />, path: '/leaves' },
      { text: 'HR Documents', icon: <HRDocIcon />, path: '/hr-documents' },
      { text: 'Reports', icon: <TrendingUpIcon />, path: '/reports' },
      { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
      { text: 'Documents', icon: <DocumentIcon />, path: '/documents' },
    ];

    // Add manager-specific items
    if (user?.role === 'manager' || user?.role === 'admin') {
      baseItems.splice(4, 0, {
        text: 'Team Leaves',
        icon: <ManagerIcon />,
        path: '/manager/leaves'
      });
    }

    // Add admin-specific items
    if (user?.role === 'admin') {
      baseItems.push(
        { text: 'User Management', icon: <PeopleIcon />, path: '/admin/users' },
        { text: 'Template Manager', icon: <TemplateIcon />, path: '/admin/templates' },
        { text: 'Admin Analytics', icon: <AnalyticsIcon />, path: '/admin/analytics' }
      );
    }

    return baseItems;
  };

  const menuItems = getMenuItems();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleProfileMenuClose();
    await logout();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const drawer = (
    <Box sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
    }}>
      {/* Logo/Brand Section */}
      <Box sx={{
        p: 3,
        borderBottom: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
      }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold', textAlign: 'center' }}>
          {appName}
        </Typography>
        <Typography variant="caption" sx={{
          display: 'block',
          textAlign: 'center',
          opacity: 0.9,
          mt: 0.5
        }}>
          Employee Self Service
        </Typography>
      </Box>

      {/* User Info Section */}
      <Box sx={{
        p: 3,
        borderBottom: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
        background: alpha(theme.palette.primary.main, 0.02),
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              background: theme.palette.gradient.primary,
            }}
            src={user?.profile_photo_path}
            alt={user?.first_name}
          >
            <AccountCircle sx={{ fontSize: 32 }} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{
              fontWeight: 'bold',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {user?.first_name} {user?.last_name}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {user?.designation}
            </Typography>
            <Chip
              label={user?.role?.toUpperCase()}
              size="small"
              sx={{
                mt: 0.5,
                height: 20,
                fontSize: '0.7rem',
                background: alpha(theme.palette.primary.main, 0.1),
                color: theme.palette.primary.main,
              }}
            />
          </Box>
        </Box>
      </Box>

      {/* Navigation Menu */}
      <Box sx={{ flex: 1, py: 2 }}>
        <List sx={{ px: 2 }}>
          {menuItems.map((item) => (
            <ListItem key={item.text} sx={{ px: 0, mb: 0.5 }}>
              <ListItemButton
                selected={location.pathname === item.path}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: 2,
                  py: 1.5,
                  px: 2,
                  transition: 'all 0.2s ease',
                  '&.Mui-selected': {
                    background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.15)} 0%, ${alpha(theme.palette.primary.main, 0.05)} 100%)`,
                    borderLeft: `4px solid ${theme.palette.primary.main}`,
                    '&:hover': {
                      background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.2)} 0%, ${alpha(theme.palette.primary.main, 0.1)} 100%)`,
                    },
                  },
                  '&:hover': {
                    background: alpha(theme.palette.action.hover, 0.5),
                    transform: 'translateX(4px)',
                  },
                }}
              >
                <ListItemIcon sx={{
                  minWidth: 40,
                  color: location.pathname === item.path ? theme.palette.primary.main : theme.palette.text.secondary,
                }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  sx={{
                    '& .MuiTypography-root': {
                      fontWeight: location.pathname === item.path ? 'bold' : 'medium',
                      color: location.pathname === item.path ? theme.palette.primary.main : theme.palette.text.primary,
                    },
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>

    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* App Bar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { lg: `calc(100% - ${drawerWidth}px)` },
          ml: { lg: `${drawerWidth}px` },
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderBottom: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
          color: theme.palette.text.primary,
        }}
      >
        <Toolbar sx={{ py: 1, minHeight: '72px !important' }}>
          <IconButton
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{
              mr: 2,
              display: { lg: 'none' },
              color: theme.palette.primary.main,
            }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h4" sx={{
              fontWeight: 'bold',
              color: theme.palette.text.primary,
              display: { xs: 'none', sm: 'block' },
            }}>
              {menuItems.find(item => item.path === location.pathname)?.text || 'Dashboard'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{
              display: { xs: 'none', md: 'block' },
              mt: 0.5,
            }}>
              Welcome back, {user?.first_name}! Here's what's happening today.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {(user?.role === 'manager' || user?.role === 'admin') && (
              <IconButton
                size="large"
                onClick={() => navigate('/manager/leaves')}
                sx={{
                  color: theme.palette.text.secondary,
                  '&:hover': {
                    background: alpha(theme.palette.primary.main, 0.1),
                    color: theme.palette.primary.main,
                  },
                }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            )}

            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="profile-menu"
              aria-haspopup="true"
              onClick={handleProfileMenuOpen}
              sx={{
                p: 0.5,
                border: `2px solid ${alpha(theme.palette.primary.main, 0.2)}`,
                '&:hover': {
                  border: `2px solid ${theme.palette.primary.main}`,
                },
              }}
            >
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  background: theme.palette.gradient.primary,
                }}
                src={user?.profile_photo_path}
                alt={user?.first_name}
              >
                <AccountCircle />
              </Avatar>
            </IconButton>

            <Menu
              id="profile-menu"
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleProfileMenuClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                sx: {
                  borderRadius: 3,
                  mt: 1,
                  minWidth: 240,
                  background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.05)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)`,
                  backdropFilter: 'blur(10px)',
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                },
              }}
            >
              <Box sx={{ p: 3, textAlign: 'center', borderBottom: `1px solid ${alpha(theme.palette.divider, 0.1)}` }}>
                <Avatar
                  sx={{
                    width: 56,
                    height: 56,
                    mx: 'auto',
                    mb: 1,
                    background: theme.palette.gradient.primary,
                  }}
                  src={user?.profile_photo_path}
                  alt={user?.first_name}
                >
                  <AccountCircle sx={{ fontSize: 32 }} />
                </Avatar>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                  {user?.first_name} {user?.last_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {user?.email}
                </Typography>
                <Chip
                  label={`${user?.designation} • ${user?.role?.toUpperCase()}`}
                  size="small"
                  sx={{
                    mt: 1,
                    background: alpha(theme.palette.primary.main, 0.1),
                    color: theme.palette.primary.main,
                  }}
                />
              </Box>

              <MenuItem
                onClick={() => { handleProfileMenuClose(); navigate('/profile'); }}
                sx={{
                  mx: 1,
                  my: 0.5,
                  borderRadius: 2,
                  '&:hover': {
                    background: alpha(theme.palette.primary.main, 0.1),
                  },
                }}
              >
                <ListItemIcon>
                  <PersonIcon fontSize="small" color="primary" />
                </ListItemIcon>
                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                  View Profile
                </Typography>
              </MenuItem>

              <Divider sx={{ mx: 1 }} />

              <MenuItem
                onClick={handleLogout}
                sx={{
                  mx: 1,
                  my: 0.5,
                  borderRadius: 2,
                  '&:hover': {
                    background: alpha(theme.palette.error.main, 0.1),
                    '& .MuiListItemIcon-root, & .MuiTypography-root': {
                      color: theme.palette.error.main,
                    },
                  },
                }}
              >
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                  Sign Out
                </Typography>
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Navigation Drawer */}
      <Box
        component="nav"
        sx={{ width: { lg: drawerWidth }, flexShrink: { lg: 0 } }}
      >
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', lg: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              border: 'none',
            },
          }}
        >
          {drawer}
        </Drawer>

        {/* Desktop Drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', lg: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              border: 'none',
              boxShadow: '4px 0 20px rgba(0, 0, 0, 0.05)',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { lg: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          background: `linear-gradient(135deg, ${alpha(theme.palette.grey[50], 0.8)} 0%, ${alpha(theme.palette.grey[100], 0.4)} 100%)`,
        }}
      >
        <Toolbar sx={{ minHeight: '72px !important' }} />
        <Box sx={{
          p: { xs: 2, sm: 3, md: 4, lg: 5 },
          maxWidth: '1600px',
          mx: 'auto',
          width: '100%',
        }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default Layout;