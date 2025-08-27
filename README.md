README
======

はじめに
--------

本アプリは、APIサーバーにリクエストして得たレスポンスをもとにグラフを描画するアプリである。


準備
----

グラフ表示アプリは、AWS Amplifyサービスでホストする。  
AmplifyサービスへのデプロイにGitリポジトリが必要であるため、AWS CodeCommit にリポジトリを作成する。

1. ローカルリポジトリ作成

    本リポジトリをローカルにcloneする。

2. リモートリポジトリ作成

    AWS CodeCommitにリポジトリを作成する。

    ```
    $ aws codecommit create-repository --repository-name predictive-maintenance-console --profile my_aws_account
    ```
    レスポンス例
    ```
    {
        "repositoryMetadata": {
            "accountId": "783473499107",
            "repositoryId": "22bb3380-e3a2-4b5e-8b0a-fb3b929847d4",
            "repositoryName": "predictive-maintenance-console",
            "lastModifiedDate": "2023-06-13T18:44:56.277000+09:00",
            "creationDate": "2023-06-13T18:44:56.277000+09:00",
            "cloneUrlHttp": "https://git-codecommit.ap-northeast-1.amazonaws.com/v1/repos/predictive-maintenance-console",
            "cloneUrlSsh": "ssh://git-codecommit.ap-northeast-1.amazonaws.com/v1/repos/predictive-maintenance-console",
            "Arn": "arn:aws:codecommit:ap-northeast-1:783473499107:predictive-maintenance-console"
        }
    }
    ```

3. ローカルリポジトリにリモートリポジトリを追加

    上で作成したCodeCommitリポジトリを追加
    ```
    $ git remote add codecommit リポジトリURL
    ```
    e.g.
    ```
    $ git remote add codecommit https://git-codecommit.ap-northeast-1.amazonaws.com/v1/repos/predictive-maintenance-console
    ```

4. リモートリポジトリにpush

    ユーザーとパスワードを聞かれる可能性がある。  
    "準備" -> "AWSアカウント作成" -> "ここでの作業" -> "9. AWS CodeCimmit用の認証情報の作成" で取得している情報を入力する。
    ```
    $ git push codecommit master
    ```
