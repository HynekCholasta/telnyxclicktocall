#!/bin/bash

# Click to Call Frontend Deployment Script
# This script builds and deploys the React app to AWS S3

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BUCKET_NAME=""
REGION="us-east-1"
CLOUDFRONT_DISTRIBUTION_ID=""
PROFILE="default"

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to show usage
show_usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -b, --bucket NAME     S3 bucket name (required)"
    echo "  -r, --region REGION   AWS region (default: us-east-1)"
    echo "  -c, --cloudfront ID   CloudFront distribution ID (optional)"
    echo "  -p, --profile PROFILE AWS profile (default: default)"
    echo "  -h, --help            Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 -b my-click-to-call-bucket"
    echo "  $0 -b my-bucket -r us-west-2 -c E1234567890ABCD"
    echo "  $0 -b my-bucket -p production"
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -b|--bucket)
            BUCKET_NAME="$2"
            shift 2
            ;;
        -r|--region)
            REGION="$2"
            shift 2
            ;;
        -c|--cloudfront)
            CLOUDFRONT_DISTRIBUTION_ID="$2"
            shift 2
            ;;
        -p|--profile)
            PROFILE="$2"
            shift 2
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            show_usage
            exit 1
            ;;
    esac
done

# Validate required parameters
if [[ -z "$BUCKET_NAME" ]]; then
    print_error "S3 bucket name is required"
    show_usage
    exit 1
fi

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    print_error "AWS CLI is not installed. Please install it first."
    exit 1
fi

# Check if Node.js and npm are installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install it first."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install it first."
    exit 1
fi

print_status "Starting deployment process..."

# Step 1: Install dependencies
print_status "Installing dependencies..."
npm install
if [[ $? -eq 0 ]]; then
    print_success "Dependencies installed successfully"
else
    print_error "Failed to install dependencies"
    exit 1
fi

# Step 2: Build the application
print_status "Building the application..."
npm run build
if [[ $? -eq 0 ]]; then
    print_success "Application built successfully"
else
    print_error "Failed to build application"
    exit 1
fi

# Step 3: Check if build directory exists
if [[ ! -d "build" ]]; then
    print_error "Build directory not found. Build process may have failed."
    exit 1
fi

# Step 4: Deploy to S3
print_status "Deploying to S3 bucket: $BUCKET_NAME"
aws s3 sync build/ s3://$BUCKET_NAME --delete --profile $PROFILE --region $REGION
if [[ $? -eq 0 ]]; then
    print_success "Successfully deployed to S3"
else
    print_error "Failed to deploy to S3"
    exit 1
fi

# Step 5: Invalidate CloudFront cache (if distribution ID provided)
if [[ -n "$CLOUDFRONT_DISTRIBUTION_ID" ]]; then
    print_status "Invalidating CloudFront cache..."
    aws cloudfront create-invalidation \
        --distribution-id $CLOUDFRONT_DISTRIBUTION_ID \
        --paths "/*" \
        --profile $PROFILE \
        --region $REGION
    
    if [[ $? -eq 0 ]]; then
        print_success "CloudFront cache invalidation initiated"
    else
        print_warning "Failed to invalidate CloudFront cache"
    fi
fi

# Step 6: Get S3 website URL
print_status "Getting S3 website URL..."
WEBSITE_URL=$(aws s3api get-bucket-website --bucket $BUCKET_NAME --profile $PROFILE --region $REGION --query 'WebsiteEndpoint' --output text 2>/dev/null || echo "")

if [[ -n "$WEBSITE_URL" ]]; then
    print_success "S3 Website URL: http://$WEBSITE_URL"
else
    print_warning "Could not retrieve S3 website URL. Check if static website hosting is enabled."
fi

# Step 7: Display deployment summary
print_success "Deployment completed successfully!"
echo ""
echo "Deployment Summary:"
echo "==================="
echo "S3 Bucket: $BUCKET_NAME"
echo "Region: $REGION"
echo "Profile: $PROFILE"
if [[ -n "$CLOUDFRONT_DISTRIBUTION_ID" ]]; then
    echo "CloudFront: $CLOUDFRONT_DISTRIBUTION_ID"
fi
if [[ -n "$WEBSITE_URL" ]]; then
    echo "Website URL: http://$WEBSITE_URL"
fi
echo ""
echo "Next steps:"
echo "1. Test your application at the website URL"
echo "2. Configure your n8n backend with the correct webhook endpoints"
echo "3. Update your environment variables with the new URLs"
echo "4. Test the complete click-to-call flow"

print_success "Deployment script completed!"
