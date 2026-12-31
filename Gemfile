source "https://rubygems.org"

# You may use http://rbenv.org/ or https://rvm.io/ to install and use this version
ruby ">= 3.1.0"

gem "fastlane"
gem 'cocoapods', '>= 1.13', '!= 1.15.0', '!= 1.15.1'
gem 'activesupport', '>= 7.2.3.1'
gem 'xcodeproj', '< 1.26.0'

# Fixed versions for security
gem 'addressable', '>= 2.10.0'
gem 'concurrent-ruby', '>= 1.3.7'
gem 'rexml', '>= 3.3.9'
gem 'aws-sdk-s3', '>= 1.208.0'
gem 'faraday', '>= 1.10.5'
gem 'jwt', '>= 3.2.0'

# Ruby 3.4.0 has removed some libraries from the standard library.
gem 'bigdecimal'
gem 'logger'
gem 'benchmark'
gem 'mutex_m'
gem 'nkf'

plugins_path = File.join(File.dirname(__FILE__), 'fastlane', 'Pluginfile')
eval_gemfile(plugins_path) if File.exist?(plugins_path)
