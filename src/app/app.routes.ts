import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { NavigationGuard } from './core/guards/navigation.guard';
import { RoleGuard } from './core/guards/role.guard';
import { LoginComponent } from './modules/auth/components/login/login.component';
import { RegisterComponent } from './modules/auth/components/register/register.component';
import { VerifyOtpComponent } from './modules/auth/components/verify-otp/verify-otp.component';
import { ForgotPasswordComponent } from './modules/auth/components/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './modules/auth/components/reset-password/reset-password.component';
import { DisabledUserFlowComponent } from './modules/auth/components/disabled-user-flow/disabled-user-flow.component';
import { EmailLinkHandlerComponent } from './modules/auth/components/email-link-handler/email-link-handler.component';
import { DashboardComponent } from './modules/dashboard/dashboard.component';
import { ActivityListComponent } from './modules/activities/components/activity-list/activity-list.component';
import { ActivityDetailsComponent } from './modules/activities/components/activity-details/activity-details.component';
import { StudentListComponent } from './modules/students/components/student-list/student-list.component';
import { Events } from './modules/events/events';
import { EventDetail } from './modules/events/components/event-detail/event-detail';
import { EventCreate } from './modules/events/components/event-create/event-create';
import { ActivityTreeComponent } from './modules/activities/components/activity-tree/activity-tree.component';
import { StudentProfile } from './modules/students/components/student-profile/student-profile';
import { PollResultsPageComponent } from './modules/events/components/poll-results-page/poll-results-page.component';

export const routes: Routes = [
    {
        path: '',
        redirectTo: '/auth/login',
        pathMatch: 'full'
    },
    {
        path: 'auth',
        canActivate: [NavigationGuard],
        children: [
            {
                path: 'login',
                component: LoginComponent,
                title: 'Login - EMS'
            },
            {
                path: 'register',
                component: RegisterComponent,
                title: 'Register - EMS'
            },
            {
                path: 'verify-otp',
                component: VerifyOtpComponent,
                title: 'Verify Email - EMS'
            },
            {
                path: 'forgot-password',
                component: ForgotPasswordComponent,
                title: 'Forgot Password - EMS'
            },
            {
                path: 'reset-password',
                component: ResetPasswordComponent,
                title: 'Reset Password - EMS'
            },
            {
                path: 'email-link-handler',
                component: EmailLinkHandlerComponent,
                title: 'Processing Link - EMS'
            },
            {
                path: 'disabled-user-flow',
                component: DisabledUserFlowComponent,
                title: 'Account Activation - EMS'
            }
        ]
    },
    {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Dashboard - EMS'
    },
    {
        path: 'activities',
        component: ActivityListComponent,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Activities - EMS'
    },
    {
        path: 'activities/:id',
        component: ActivityDetailsComponent,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Activity Details - EMS'
    },
    {
        path: 'activities/tree/:activityId/:activityName',
        component: ActivityTreeComponent,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Activity Organization Tree - EMS'
    },
    {
        path: 'events',
        component: Events,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Events - EMS'
    },
    {
        path: 'events/:id',
        component: EventDetail,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Event Details - EMS'
    },
    {
        path: 'events/create',
        component: EventCreate,
        canActivate: [AuthGuard, RoleGuard],
        title: 'Create Event - EMS'
    },
    {
        path: 'events/:eventId/poll-results',
        component: PollResultsPageComponent,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'Poll Results - EMS'
    },

    {
        path: 'students',
        canActivate: [AuthGuard, NavigationGuard],
        children: [
            {
                path: '',
                component: StudentListComponent,
                title: 'Students - EMS'
            },
            {
                path: ':id',
                component: StudentProfile,
                title: 'Student Profile - EMS'
            }
        ]
    },

    {
        path: 'profile',
        component: StudentProfile,
        canActivate: [AuthGuard, NavigationGuard],
        title: 'My Profile - EMS'
    },

    // Handle backend URL redirects for password reset
    {
        path: 'reset-password',
        component: EmailLinkHandlerComponent,
        title: 'Reset Password Redirect - EMS'
    },

    {
        path: '**',
        redirectTo: '/auth/login'
    }
];
