import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as path from "path";
import * as rds from "aws-cdk-lib/aws-rds";
import * as ec2 from "aws-cdk-lib/aws-ec2";

export class CartServiceCdkStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // 1. VPC
    const vpc = new ec2.Vpc(this, "CartVpc", {
      maxAzs: 2,
    });

    // 2. RDS PostgreSQL
    const db = new rds.DatabaseInstance(this, "CartPostgres", {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_16,
      }),
      vpc,
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.BURSTABLE3,
        ec2.InstanceSize.MICRO,
      ),
      credentials: rds.Credentials.fromGeneratedSecret("postgres"),
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      publiclyAccessible: true,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
      removalPolicy: RemovalPolicy.DESTROY,
    });

    db.connections.allowFromAnyIpv4(ec2.Port.tcp(5432));

    // 3. Lambda
    const lambdaFn = new lambda.Function(this, "CartLambda", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "src/lambda.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../dist")),
      memorySize: 512,
      timeout: Duration.seconds(30),
    });

    // 4. env variables for Lambda
    lambdaFn.addEnvironment("PGHOST", db.dbInstanceEndpointAddress);
    lambdaFn.addEnvironment("PGPORT", db.dbInstanceEndpointPort.toString());
    lambdaFn.addEnvironment("PGUSER", "postgres");
    lambdaFn.addEnvironment("PGDATABASE", "postgres");
    lambdaFn.addEnvironment(
      "PGPASSWORD",
      db.secret!.secretValueFromJson("password").unsafeUnwrap(),
    );

    // 5. API Gateway
    const api = new apigateway.RestApi(this, "NestApi", {
      restApiName: "Nest Service",
    });

    api.root.addProxy({
      defaultIntegration: new apigateway.LambdaIntegration(lambdaFn),
    });
  }
}
