import 'package:flood_blast/shared/widgets/language_switcher.dart';
import 'package:flood_blast/app/app_language.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/connection_status_bar.dart';
import '../../../shared/widgets/glass_surface.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();

  @override
  void dispose() {
    _phoneController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(context.tr('login')),
        actions: const [LanguageSwitcher()],
      ),
      body: GlassBackdrop(
        child: SafeArea(
          child: Column(
            children: [
              const LiveConnectionBanner(),
              Expanded(
                child: BlocConsumer<AuthBloc, AuthState>(
                  listener: (context, state) {
                    if (state.isAuthenticated) {
                      context.go('/');
                    }
                    if (state.error != null) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(state.error!)),
                      );
                    }
                  },
                  builder: (context, state) {
                    if (state.isLoading) {
                      return const Center(
                        child: GlassSurface(
                          padding: EdgeInsets.all(AppSpacing.xxl),
                          child: CircularProgressIndicator(),
                        ),
                      );
                    }

                    return Center(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 420),
                          child: GlassSurface(
                            padding: const EdgeInsets.all(AppSpacing.xxl),
                            borderRadius: BorderRadius.circular(AppRadii.xl),
                            child: AnimatedSwitcher(
                              duration: const Duration(milliseconds: 220),
                              child: state.isOtpSent
                                  ? Column(
                                      key: const ValueKey('otp-step'),
                                      mainAxisSize: MainAxisSize.min,
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        Icon(
                                          Icons.verified_user_rounded,
                                          size: 40,
                                          color: scheme.primary,
                                        ),
                                        const SizedBox(height: AppSpacing.md),
                                        Text(
                                          context.tr('verifyOtp'),
                                          textAlign: TextAlign.center,
                                          style: theme.textTheme.titleLarge,
                                        ),
                                        const SizedBox(height: AppSpacing.xl),
                                        TextField(
                                          controller: _otpController,
                                          decoration: InputDecoration(
                                            labelText: context.tr('otp'),
                                            prefixIcon: const Icon(
                                              Icons.pin_outlined,
                                            ),
                                          ),
                                          keyboardType: TextInputType.number,
                                          maxLength: 6,
                                        ),
                                        const SizedBox(height: AppSpacing.lg),
                                        Semantics(
                                          button: true,
                                          label: context.tr('verifyOtp'),
                                          child: FilledButton.icon(
                                            onPressed: () =>
                                                context.read<AuthBloc>().add(
                                                      VerifyOtp(
                                                        _otpController.text,
                                                      ),
                                                    ),
                                            icon: const Icon(
                                              Icons.check_circle_outline_rounded,
                                            ),
                                            label: Text(
                                              context.tr('verifyOtp'),
                                            ),
                                          ),
                                        ),
                                      ],
                                    )
                                  : Column(
                                      key: const ValueKey('phone-step'),
                                      mainAxisSize: MainAxisSize.min,
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        Icon(
                                          Icons.shield_outlined,
                                          size: 40,
                                          color: scheme.primary,
                                        ),
                                        const SizedBox(height: AppSpacing.md),
                                        Text(
                                          context.tr('login'),
                                          textAlign: TextAlign.center,
                                          style: theme.textTheme.titleLarge,
                                        ),
                                        const SizedBox(height: AppSpacing.xl),
                                        TextField(
                                          controller: _phoneController,
                                          decoration: InputDecoration(
                                            labelText: context.tr('phone'),
                                            prefixText: '+94 ',
                                            prefixIcon: const Icon(
                                              Icons.phone_outlined,
                                            ),
                                          ),
                                          keyboardType: TextInputType.phone,
                                        ),
                                        const SizedBox(height: AppSpacing.lg),
                                        Semantics(
                                          button: true,
                                          label: context.tr('sendOtp'),
                                          child: FilledButton.icon(
                                            onPressed: () =>
                                                context.read<AuthBloc>().add(
                                                      RequestOtp(
                                                        _phoneController.text,
                                                      ),
                                                    ),
                                            icon: const Icon(
                                              Icons.sms_outlined,
                                            ),
                                            label: Text(context.tr('sendOtp')),
                                          ),
                                        ),
                                      ],
                                    ),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
